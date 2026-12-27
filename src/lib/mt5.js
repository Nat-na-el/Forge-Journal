// src/lib/mt5.js — "Sign in with MetaTrader 5" is PARKED during the
// Supabase migration: it relied on Firebase custom tokens, which have
// no Supabase equivalent. See src/lib/mt5client.js and
// docs/supabase-app-migration.md for the rebuild outline.
import { MT5_PARKED_MESSAGE } from "./mt5client";

export const mt5AccountId = (login) => `mt5-${login}`;

export async function loginWithMT5() {
  throw new Error(MT5_PARKED_MESSAGE);
}

export async function syncMT5() {
  throw new Error(MT5_PARKED_MESSAGE);
}
