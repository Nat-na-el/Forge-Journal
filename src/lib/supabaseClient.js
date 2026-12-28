// src/lib/supabaseClient.js — single Supabase client for the app.
//
// Env vars (Create React App naming) override the defaults below:
// REACT_APP_SUPABASE_URL, REACT_APP_SUPABASE_PUBLISHABLE_KEY. The
// defaults are this app's own Supabase project; the publishable key is
// designed to be public in the browser, row-level security is what
// protects the data. Never put the service-role/secret key here.
import { createClient } from "@supabase/supabase-js";

const url =
  process.env.REACT_APP_SUPABASE_URL ||
  "https://rlntpkecwtylveryqgsq.supabase.co";
const publishableKey =
  process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_Tr-Bz48Fzclzx55_5CWJOA_jfT_RXr1";

export const supabaseConfigured = Boolean(url && publishableKey);

if (!supabaseConfigured && typeof console !== "undefined") {
  console.warn(
    "Supabase env vars are missing (REACT_APP_SUPABASE_URL / " +
      "REACT_APP_SUPABASE_PUBLISHABLE_KEY). Auth and data calls will fail " +
      "until they are set."
  );
}

// Fall back to inert placeholders so the landing page still renders when
// the env vars are absent (e.g. a fresh clone) instead of crashing at
// module load. Real calls will simply fail until configured.
export const supabase = createClient(
  url || "https://placeholder.supabase.co",
  publishableKey || "sb_publishable_placeholder",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);
