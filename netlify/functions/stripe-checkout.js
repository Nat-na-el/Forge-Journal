// netlify/functions/stripe-checkout.js — PARKED during the Supabase migration
// (2026-12-28). The previous implementation used firebase-admin
// (Firebase ID-token verification + Firestore writes). It must be
// rebuilt to verify the Supabase access token and write with the
// Supabase service-role key. See docs/supabase-app-migration.md.
exports.handler = async () => ({
  statusCode: 501,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    error: "Temporarily unavailable during the migration.",
    parked: true,
  }),
});
