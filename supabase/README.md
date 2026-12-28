# Forge Journal on Supabase

Foundation for the full Firebase → Supabase migration decided 2026-12-28.
Firebase stays live and untouched until the Supabase build is verified;
nothing in this folder changes the live site by itself.

- Project: `https://rlntpkecwtylveryqgsq.supabase.co` (ref `rlntpkecwtylveryqgsq`)
- Migration: `migrations/20261228024000_initial_schema.sql`
- Config: `config.toml` (no keys/secrets in it, ever)

## ⚠️ GitHub integration: merging may auto-apply migrations

Supabase is connected to the Forge-Journal GitHub repo. With the GitHub
integration's production-branch deployment enabled, **merging a migration
file to the production branch (main) can automatically apply it to the
live Supabase project**. Before any merge to main that touches
`supabase/migrations/`:

1. Check the integration settings in the Supabase dashboard
   (Project Settings → Integrations → GitHub): which branch is the
   production branch, and whether "Deploy to production" is on.
2. Prefer applying first to a preview branch / local Supabase and
   verifying, then merging deliberately.
3. Never merge a migration that has not been reviewed — it may run
   against the real project with no extra confirmation.

## Applying the migration

Option A — GitHub integration (preferred once verified): merge the
migration to the production branch and let the integration apply it,
then check Table Editor / SQL editor that the tables exist.

Option B — SQL editor (manual, one-off): Supabase dashboard → SQL Editor
→ paste the whole migration file → Run. It is written to run once on an
empty project; re-running it will fail on existing tables (that is
expected — write a new timestamped migration for later changes instead
of editing this one after it has been applied anywhere).

Option C — Supabase CLI locally: `supabase start` then
`supabase db reset` applies `supabase/migrations/` in order. (Not set up
in this repo yet beyond `config.toml`.)

## What the schema contains

| Table | Was (Firestore) | Notes |
|---|---|---|
| `profiles` | `users/{uid}` | display name, notifications, `subscription` (server-written), `credits` (spend via `decrement_credit()` RPC), `legacy_firebase_uid` |
| `accounts` | `users/{uid}/accounts` | name, broker, starting/current balance, leverage |
| `trades` | `.../accounts/{id}/trades` (+ legacy `users/{uid}/trades`) | typed money/price columns, arrays as jsonb, `account_id` nullable for legacy docs |
| `notes` | `.../notes` (Notebook) | content, tag, priority, pinned |
| `journal_entries` | `.../journal/{yyyy-mm-dd}` | one row per account per day; plan/recap jsonb |
| `playbooks` | `.../playbooks` | rules jsonb, shared flag |
| `challenges` / `challenge_payouts` | `.../challenges`, `.../challengePayouts` | |
| `backtests` | localStorage saved runs (+ clearable collection) | loose params/results jsonb |
| `spaces_posts` | `spaces` | 280-char posts, like toggle guarded by trigger |
| `mt5_config` / `mt5_credentials` | `mt5Config`, `mt5Credentials` | RLS on, **no policies** — service role only |
| storage bucket `trade-screenshots` | Firebase Storage `users/{uid}/accounts/...` | private; owner-only policies on the uid folder |

Every app table has `legacy_id` (old Firestore doc id, for idempotent
re-import) and `data jsonb` (any schemaless fields, so import loses
nothing). RLS is enabled everywhere: owner-only access, and
email/password users must have confirmed their email
(`public.is_verified_user()`), mirroring `firestore.rules`. A trigger
creates the `profiles` row when an auth user is created.

## Environment variables the app will need

This is a Create React App app, so client vars must start with
`REACT_APP_` (not `VITE_`) and are baked in at build time:

```bash
# Browser (safe to expose; RLS is the protection) — Netlify env + local .env
REACT_APP_SUPABASE_URL=https://rlntpkecwtylveryqgsq.supabase.co
REACT_APP_SUPABASE_ANON_KEY=<publishable/anon key from dashboard → Settings → API>

# Server only (Netlify functions) — never in the browser, never in git/chat
SUPABASE_SERVICE_ROLE_KEY=<service role key>
# Existing server vars that stay: STRIPE_SECRET_KEY, METAAPI_TOKEN (or
# mt5_config row), mentor AI key. FIREBASE_SERVICE_ACCOUNT goes away
# once the functions are rewritten.
```

## Auth settings to configure (dashboard → Authentication)

1. **Email provider on, "Confirm email" on** — new email/password users
   must click the confirmation link before they get a session.
2. **Site URL:** `https://journalx.netlify.app`
3. **Redirect URLs:** `https://journalx.netlify.app/**` and
   `http://localhost:3000/**` (plus Netlify deploy-preview URLs while
   testing, e.g. `https://deploy-preview-*--journalx.netlify.app/**`).
4. **Google provider on** — needs a Google Cloud OAuth client; authorised
   redirect URI is the Supabase callback:
   `https://rlntpkecwtylveryqgsq.supabase.co/auth/v1/callback`.
   Client ID/secret go in the dashboard, never in git.
5. **Email templates / SMTP:** set the sender name to "Forge Journal".
   Supabase's built-in email is rate-limited and can land in spam (same
   problem Firebase had); for production, configure custom SMTP on a
   domain with SPF/DKIM. Until then, tell testers to check Spam.

`config.toml` mirrors the non-secret parts of these settings for local
development; dashboard settings are what the hosted project uses.

## Data import outline (from the Firebase export)

1. Export only Natnael's real data (his Firebase UID): profile doc,
   6 accounts, and each account's trades/notes/journal/playbooks/
   challenges/challengePayouts/backtests, plus screenshot files.
   Keep the JSON export as the backup of record.
2. Create his Supabase auth user (Google sign-in with the same email, or
   email/password + confirmation). The trigger creates his profile;
   stamp `profiles.legacy_firebase_uid` with the old UID.
3. Import with the service role (script or SQL), parents first:
   accounts → playbooks → trades (map old playbook doc id via
   `legacy_id`) → notes → journal_entries → challenges →
   challenge_payouts → backtests. Convert Firestore timestamps to
   `timestamptz`, date keys to `entry_date`, numeric strings (`rr`,
   `riskPerTrade`) to numbers, and keep the original document in `data`.
   Upsert on `(owner_id, legacy_id)` so re-runs are safe.
4. Copy screenshots to the `trade-screenshots` bucket under
   `users/{new_uid}/accounts/{new_account_id}/trades/...` and rewrite
   `trades.screenshot_url`.
5. Verify counts and spot-check balances/P&L against the live journal
   before any cutover. Delete Firebase test users only after that.

## Open decisions

- **MT5 sync:** rebuild the Netlify function on Supabase (verify Supabase
  JWT, service-role writes to `mt5_credentials`, MetaApi token in
  `mt5_config` or env) now, or park until the core journal works?
  Note the old Firebase custom-token MT5 sign-in (`src/lib/mt5.js`) has
  no direct equivalent and is not recreated here.
- **Stripe:** keep subscriptions/credits in v1 (schema supports it;
  checkout/session functions need rewriting to service-role writes and
  a webhook), or park payments until after cutover?
- **Spaces:** keep the community feed in v1 (schema + like-guard are
  ready) or park it? With no clients, it is currently just Natnael.
- **Custom SMTP / domain** for confirmation mail out of spam.
