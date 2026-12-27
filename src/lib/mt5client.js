// src/lib/mt5client.js — MT5 sync is PARKED during the Supabase
// migration (2026-12-28). The old implementation verified the user
// with a Firebase ID token, stored MetaApi credentials in Firestore
// (mt5Config/mt5Credentials) and imported trades client-side; the
// "sign in with MT5" flow also relied on Firebase custom tokens,
// which have no Supabase equivalent.
//
// To rebuild: a Netlify function that (1) verifies the Supabase access
// token, (2) talks to MetaApi with the server-side token, (3) writes
// mt5_config/mt5_credentials and trades with the Supabase service-role
// key. The schema already has those tables (service-role only).
// See docs/supabase-app-migration.md.
export const MT5_PARKED_MESSAGE =
  "MT5 sync is temporarily unavailable during the migration. " +
  "You can still add accounts and trades manually.";

export const mt5AccountId = (login) => `mt5-${login}`;

export async function connectMT5Account() {
  throw new Error(MT5_PARKED_MESSAGE);
}

export async function syncMT5Account() {
  throw new Error(MT5_PARKED_MESSAGE);
}
