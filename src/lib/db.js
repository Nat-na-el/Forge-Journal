// src/lib/db.js — data layer over Supabase tables.
//
// The pages were written against Firestore paths like
//   users/{uid}/accounts/{accountId}/trades/{tradeId}
// and plain document objects. This module keeps that calling shape
// (collection/doc/getDocs/getDoc/addDoc/setDoc/updateDoc/deleteDoc/
// query/orderBy/limit/writeBatch/serverTimestamp/increment/arrayUnion/
// arrayRemove) and maps it onto the Supabase schema in
// supabase/migrations/, so page logic and field names stay identical.
//
// Mapping rules:
// * Typed columns are filled from the legacy fields (see TABLE_COLUMNS)
//   and the full legacy object is kept in the row's `data` jsonb, so
//   nothing schemaless is lost.
// * Reads return { ...data, ...typed fields mapped back, createdAt,
//   updatedAt } with timestamps as Date objects (the UI already
//   handles Date/string/Firestore-Timestamp shapes).
// * Journal day notes keep their yyyy-mm-dd document id (entry_date).
// * profiles.subscription / credits are server-written only: client
//   writes to them are dropped, and credits: increment(-1) goes
//   through the decrement_credit() RPC, matching the RLS grants.
import { supabase } from "./supabaseClient";

// Legacy collection name -> Supabase table.
const COLLECTION_TABLES = {
  accounts: "accounts",
  trades: "trades",
  notes: "notes",
  journal: "journal_entries",
  playbooks: "playbooks",
  challenges: "challenges",
  challengePayouts: "challenge_payouts",
  backtests: "backtests",
  spaces: "spaces_posts",
};

// Legacy field -> typed column, per table. Fields not listed live only
// in `data`. Numeric/date/uuid coercion is applied where noted.
const TABLE_COLUMNS = {
  profiles: {
    displayName: "display_name",
    email: "email",
    notifications: "notifications",
  },
  accounts: {
    name: "name",
    broker: "broker",
    currency: "currency",
    starting_balance: "starting_balance",
    current_balance: "current_balance",
    leverage: "leverage",
    profitCalculation: "profit_calculation",
    connectionType: "connection_type",
  },
  playbooks: {
    name: "name",
    description: "description",
    market: "market",
    timeframe: "timeframe",
    riskPerTrade: "risk_per_trade",
    entryCriteria: "entry_criteria",
    exitCriteria: "exit_criteria",
    rules: "rules",
    color: "color",
    icon: "icon",
    shared: "shared",
  },
  trades: {
    pair: "pair",
    direction: "direction",
    status: "status",
    entry: "entry",
    exit: "exit",
    stopLoss: "stop_loss",
    takeProfit: "take_profit",
    pnl: "pnl",
    rr: "rr",
    lotSize: "lot_size",
    openDateTime: "open_at",
    closeDateTime: "close_at",
    playbookId: "playbook_id",
    playbook: "playbook",
    strategy: "strategy",
    notes: "notes",
    screenshotUrl: "screenshot_url",
    rating: "rating",
    reviewed: "reviewed",
    source: "source",
    confluences: "confluences",
    mistakes: "mistakes",
    playbookRules: "playbook_rules",
    playbookChecks: "playbook_checks",
  },
  notes: {
    content: "content",
    tag: "tag",
    priority: "priority",
    date: "note_date",
    isPinned: "is_pinned",
  },
  journal_entries: {
    date: "entry_date",
    note: "note",
    reviewed: "reviewed",
    plan: "plan",
    recap: "recap",
  },
  challenges: {
    title: "title",
    description: "description",
    type: "type",
    target: "target",
    startDate: "start_date",
    endDate: "end_date",
    reward: "reward",
    completed: "completed",
    archived: "archived",
  },
  challenge_payouts: {
    challengeId: "challenge_id",
    challengeTitle: "challenge_title",
    reward: "reward",
    paidAt: "paid_at",
  },
  backtests: {
    name: "name",
    symbol: "symbol",
    strategy: "strategy",
    params: "params",
    results: "results",
  },
  spaces_posts: {
    content: "content",
    userId: "author_id",
    userName: "user_name",
    likes: "likes",
    likedBy: "liked_by",
  },
};

const NUMERIC_COLUMNS = new Set([
  "starting_balance", "current_balance", "leverage", "risk_per_trade",
  "entry", "exit", "stop_loss", "take_profit", "pnl", "rr", "lot_size",
  "rating", "target", "likes",
]);
const TIMESTAMP_COLUMNS = new Set([
  "open_at", "close_at", "note_date", "paid_at",
]);
const DATE_COLUMNS = new Set(["entry_date", "start_date", "end_date"]);
const UUID_COLUMNS = new Set(["playbook_id", "challenge_id", "author_id"]);

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value) => typeof value === "string" && UUID_RE.test(value);

// ---------------------------------------------------------------------------
// Sentinels (serverTimestamp / increment / arrayUnion / arrayRemove)
// ---------------------------------------------------------------------------

class Sentinel {
  constructor(kind, value) {
    this.kind = kind;
    this.value = value;
  }
}
export const serverTimestamp = () => new Sentinel("serverTimestamp");
export const increment = (value) => new Sentinel("increment", value);
export const arrayUnion = (...values) => new Sentinel("arrayUnion", values);
export const arrayRemove = (...values) => new Sentinel("arrayRemove", values);

const isSentinel = (value) => value instanceof Sentinel;

// Resolve sentinels that do not need the existing row; increment and
// array ops are handled against the current row in updateDoc.
function resolveValue(value) {
  if (isSentinel(value)) {
    if (value.kind === "serverTimestamp") return new Date().toISOString();
    return undefined;
  }
  if (value && typeof value.toDate === "function") {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  return value;
}

function cleanForJson(value) {
  if (value === undefined) return undefined;
  if (isSentinel(value)) return resolveValue(value);
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value.toDate === "function") {
    return value.toDate().toISOString();
  }
  if (Array.isArray(value)) return value.map(cleanForJson);
  if (value && typeof value === "object") {
    const out = {};
    Object.entries(value).forEach(([k, v]) => {
      const cleaned = cleanForJson(v);
      if (cleaned !== undefined) out[k] = cleaned;
    });
    return out;
  }
  return value;
}

// ---------------------------------------------------------------------------
// References
// ---------------------------------------------------------------------------

// db handle passed around by pages; the real client is module-level.
export const db = { supabase: true };

function makeRef(segments) {
  return {
    segments,
    id: segments[segments.length - 1],
    path: segments.join("/"),
  };
}

export function collection(_db, ...segments) {
  return { ...makeRef(segments.flat()), isCollection: true };
}

export function doc(...args) {
  // doc(db, ...segments) | doc(collectionRef) | doc(collectionRef, id)
  const [first, ...rest] = args;
  if (first && first.isCollection) {
    const id = rest[0] || null;
    return {
      ...makeRef(id ? [...first.segments, id] : first.segments),
      isCollection: false,
      autoId: !id,
    };
  }
  return { ...makeRef(rest.flat()), isCollection: false };
}

export function query(ref, ...constraints) {
  return { ...ref, constraints };
}
export function orderBy(field, direction = "asc") {
  return { type: "orderBy", field, direction };
}
export function limit(count) {
  return { type: "limit", count };
}
export function where(field, op, value) {
  return { type: "where", field, op, value };
}

// Resolve a Firestore-style path to { table, ownerId, accountId, docId }.
function resolvePath(segments) {
  if (segments[0] === "spaces") {
    return { table: "spaces_posts", docId: segments[1] || null };
  }
  if (segments[0] !== "users" || !segments[1]) {
    throw new Error(`Unsupported data path: ${segments.join("/")}`);
  }
  const ownerId = segments[1];
  if (segments.length === 2) return { table: "profiles", ownerId, docId: ownerId };
  const collectionName = segments[2];
  if (collectionName === "accounts") {
    if (segments.length === 3) return { table: "accounts", ownerId };
    if (segments.length === 4) {
      return { table: "accounts", ownerId, docId: segments[3] };
    }
    const table = COLLECTION_TABLES[segments[4]];
    if (!table) throw new Error(`Unsupported collection: ${segments[4]}`);
    return {
      table,
      ownerId,
      accountId: segments[3],
      docId: segments[5] || null,
    };
  }
  // Legacy account-less collection, e.g. users/{uid}/trades.
  const table = COLLECTION_TABLES[collectionName];
  if (!table) throw new Error(`Unsupported collection: ${collectionName}`);
  return { table, ownerId, accountId: null, docId: segments[3] || null };
}

// ---------------------------------------------------------------------------
// Row <-> legacy object
// ---------------------------------------------------------------------------

function coerceForColumn(column, value) {
  const resolved = resolveValue(value);
  if (resolved === undefined || resolved === null) return resolved;
  if (NUMERIC_COLUMNS.has(column)) {
    const num = Number(resolved);
    return Number.isFinite(num) ? num : null;
  }
  if (TIMESTAMP_COLUMNS.has(column)) {
    const date = new Date(resolved);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  if (DATE_COLUMNS.has(column)) {
    return String(resolved).slice(0, 10);
  }
  if (UUID_COLUMNS.has(column)) {
    return isUuid(resolved) ? resolved : null;
  }
  return resolved;
}

// Build the Supabase row for a legacy payload. `existingData` merges
// into `data` for partial updates so untouched fields survive.
function payloadToRow(table, payload, { ownerId, accountId, existingData } = {}) {
  const row = {};
  const columns = TABLE_COLUMNS[table] || {};
  const data = { ...(existingData || {}) };

  Object.entries(payload || {}).forEach(([field, value]) => {
    // Server-written profile fields never go up from the client.
    if (table === "profiles" && (field === "subscription" || field === "credits")) {
      return;
    }
    if (field === "createdAt" || field === "updatedAt") {
      const resolved = resolveValue(value);
      if (resolved) data[field] = resolved;
      return;
    }
    const cleaned = cleanForJson(value);
    if (cleaned !== undefined) data[field] = cleaned;
    const column = columns[field];
    if (column) {
      const coerced = coerceForColumn(column, value);
      if (coerced !== undefined) row[column] = coerced;
    }
  });

  if (table === "profiles") {
    row.id = ownerId;
  } else if (table === "spaces_posts") {
    if (!row.author_id && ownerId) row.author_id = ownerId;
  } else {
    if (ownerId) row.owner_id = ownerId;
    if (accountId !== undefined) {
      row.account_id = isUuid(accountId) ? accountId : null;
    }
  }
  row.data = data;
  return row;
}

function rowToLegacy(table, row) {
  if (!row) return null;
  const legacy = { ...(row.data || {}) };
  const columns = TABLE_COLUMNS[table] || {};
  Object.entries(columns).forEach(([field, column]) => {
    if (row[column] !== null && row[column] !== undefined) {
      // Keep the raw legacy value for rr/riskPerTrade (number, numeric
      // string or "") when data carries it; typed column is the parse.
      if ((field === "rr" || field === "riskPerTrade") && field in legacy) return;
      legacy[field] =
        column === "liked_by" ? [...(row[column] || [])] : row[column];
    }
  });
  if (table === "profiles") {
    legacy.subscription = row.subscription ?? legacy.subscription ?? null;
    legacy.credits = row.credits ?? legacy.credits ?? 0;
    if (row.email) legacy.email = row.email;
  }
  if (row.created_at) legacy.createdAt = new Date(row.created_at);
  if (row.updated_at) legacy.updatedAt = new Date(row.updated_at);
  return legacy;
}

function snapshotId(table, row) {
  // Day notes are keyed by date in the UI (map[d.id]).
  if (table === "journal_entries") return row.entry_date;
  return row.id;
}

function makeDocSnapshot(table, row, ref) {
  return {
    id: row ? snapshotId(table, row) : ref?.id,
    ref,
    exists: () => Boolean(row),
    data: () => (row ? rowToLegacy(table, row) : undefined),
  };
}

function throwIfError(error) {
  if (error) throw new Error(error.message || "Database request failed");
}

function applyOwnerFilters(queryBuilder, { table, ownerId, accountId }) {
  let q = queryBuilder;
  if (table === "profiles") {
    q = q.eq("id", ownerId);
  } else if (table !== "spaces_posts") {
    q = q.eq("owner_id", ownerId);
    if (accountId !== undefined && accountId !== null) {
      q = q.eq("account_id", accountId);
    }
  }
  return q;
}

function docFilter(queryBuilder, { table, docId }) {
  if (table === "journal_entries") return queryBuilder.eq("entry_date", docId);
  return queryBuilder.eq("id", docId);
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export async function getDocs(ref) {
  const target = resolvePath(ref.segments);
  let q = supabase.from(target.table).select("*");
  q = applyOwnerFilters(q, target);

  (ref.constraints || []).forEach((constraint) => {
    if (constraint.type === "orderBy") {
      const column =
        constraint.field === "createdAt"
          ? "created_at"
          : (TABLE_COLUMNS[target.table] || {})[constraint.field] ||
            constraint.field;
      q = q.order(column, { ascending: constraint.direction !== "desc" });
    } else if (constraint.type === "limit") {
      q = q.limit(constraint.count);
    } else if (constraint.type === "where") {
      const column =
        (TABLE_COLUMNS[target.table] || {})[constraint.field] || constraint.field;
      if (constraint.op === "==") q = q.eq(column, constraint.value);
    }
  });

  const { data, error } = await q;
  throwIfError(error);
  const rows = data || [];
  const docs = rows.map((row) =>
    makeDocSnapshot(
      target.table,
      row,
      makeRef([...ref.segments, snapshotId(target.table, row)])
    )
  );
  return {
    docs,
    size: docs.length,
    empty: docs.length === 0,
    forEach: (fn) => docs.forEach(fn),
  };
}

export async function getDoc(ref) {
  const target = resolvePath(ref.segments);
  let q = supabase.from(target.table).select("*");
  q = applyOwnerFilters(q, target);
  q = docFilter(q, target);
  const { data, error } = await q.maybeSingle();
  throwIfError(error);
  return makeDocSnapshot(target.table, data, ref);
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export async function addDoc(collectionRef, payload) {
  const target = resolvePath(collectionRef.segments);
  const row = payloadToRow(target.table, payload, target);
  const { data, error } = await supabase
    .from(target.table)
    .insert(row)
    .select()
    .single();
  throwIfError(error);
  return makeRef([...collectionRef.segments, snapshotId(target.table, data)]);
}

async function fetchExistingRow(target) {
  let q = supabase.from(target.table).select("*");
  q = applyOwnerFilters(q, target);
  q = docFilter(q, target);
  const { data, error } = await q.maybeSingle();
  throwIfError(error);
  return data;
}

export async function setDoc(ref, payload, options = {}) {
  const target = resolvePath(ref.segments);

  // doc(collectionRef) with no id: an insert with a generated id.
  if (ref.autoId || !target.docId) {
    const row = payloadToRow(target.table, payload, target);
    const { data, error } = await supabase
      .from(target.table)
      .insert(row)
      .select()
      .single();
    throwIfError(error);
    return makeRef([...ref.segments, snapshotId(target.table, data)]);
  }

  const existing = await fetchExistingRow(target);
  if (existing) {
    return updateRow(target, existing, payload, ref);
  }

  const row = payloadToRow(target.table, payload, target);
  if (target.table === "journal_entries") {
    row.entry_date = target.docId;
    row.data = { ...row.data, date: target.docId };
  } else if (target.table !== "profiles" && isUuid(target.docId)) {
    row.id = target.docId;
  } else if (target.table !== "profiles") {
    // Non-uuid legacy ids (CSV import keys, MT5 ids) are kept for
    // traceability; the row gets a generated uuid.
    row.legacy_id = target.docId;
  }
  const { data, error } = await supabase
    .from(target.table)
    .insert(row)
    .select()
    .single();
  throwIfError(error);
  return makeRef([...ref.segments.slice(0, -1), snapshotId(target.table, data)]);
}

async function updateRow(target, existing, payload, ref) {
  // credits: increment(-1) is the one client write allowed on credits,
  // via the RPC; everything else on the profile is a normal update.
  const { credits, ...rest } = payload || {};
  if (
    target.table === "profiles" &&
    isSentinel(credits) &&
    credits.kind === "increment" &&
    credits.value === -1
  ) {
    const { error } = await supabase.rpc("decrement_credit");
    throwIfError(error);
    if (!Object.keys(rest).length) return ref;
  }

  // Resolve increment/array ops against the current row (Spaces likes).
  const resolvedPayload = { ...rest };
  Object.entries(resolvedPayload).forEach(([field, value]) => {
    if (!isSentinel(value)) return;
    const column = (TABLE_COLUMNS[target.table] || {})[field];
    const current = column ? existing[column] : existing.data?.[field];
    if (value.kind === "increment") {
      resolvedPayload[field] = (Number(current) || 0) + value.value;
    } else if (value.kind === "arrayUnion") {
      resolvedPayload[field] = [
        ...new Set([...(current || []), ...value.value]),
      ];
    } else if (value.kind === "arrayRemove") {
      resolvedPayload[field] = (current || []).filter(
        (item) => !value.value.includes(item)
      );
    }
  });

  const row = payloadToRow(target.table, resolvedPayload, {
    ...target,
    existingData: existing.data || {},
  });
  // Identity/ownership columns are immutable on update (and profiles /
  // spaces have column grants that would reject them anyway).
  delete row.id;
  delete row.owner_id;
  delete row.account_id;
  delete row.author_id;
  if (target.table === "profiles") delete row.email;
  if (target.table === "spaces_posts") {
    // Only likes may change (guard trigger + column grants).
    Object.keys(row).forEach((key) => {
      if (!["likes", "liked_by"].includes(key)) delete row[key];
    });
  }

  let q = supabase.from(target.table).update(row);
  q = applyOwnerFilters(q, target);
  q = docFilter(q, target);
  const { error } = await q;
  throwIfError(error);
  return ref;
}

export async function updateDoc(ref, payload) {
  const target = resolvePath(ref.segments);
  const existing = await fetchExistingRow(target);
  if (!existing) throw new Error("Document does not exist");
  return updateRow(target, existing, payload, ref);
}

export async function deleteDoc(ref) {
  const target = resolvePath(ref.segments);
  let q = supabase.from(target.table).delete();
  q = applyOwnerFilters(q, target);
  q = docFilter(q, target);
  const { error } = await q;
  throwIfError(error);
}

// Sequential batch: same calling shape as Firestore writeBatch. Not
// atomic across rows (Postgres would need an RPC for that); callers
// already treat partial failure as recoverable (CSV import dedupes on
// re-import, account clear reports skipped collections).
export function writeBatch() {
  const ops = [];
  return {
    set: (ref, payload, options) => ops.push(() => setDoc(ref, payload, options)),
    update: (ref, payload) => ops.push(() => updateDoc(ref, payload)),
    delete: (ref) => ops.push(() => deleteDoc(ref)),
    commit: async () => {
      for (const op of ops) await op();
    },
  };
}
