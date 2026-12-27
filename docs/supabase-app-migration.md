# Forge Journal — Supabase app migration

Branch `migrate/supabase-app` (from `migrate/supabase-foundation`, PR #10).
Local only so far: nothing pushed, merged, or applied to the live
Supabase project, and nothing deleted in Firebase or Supabase.

**Fresh start (owner decision, 2026-12-28):** no data import and no
backup migration. The Supabase app starts empty; Natnael recreates his
journal accounts himself. The old Firebase data is simply left behind
(deleting it is a separate, later decision).

## What changed

### New data/auth layer (`src/lib/`)
- `supabaseClient.js` — single `@supabase/supabase-js` client from
  `REACT_APP_SUPABASE_URL` / `REACT_APP_SUPABASE_PUBLISHABLE_KEY`.
  Missing env vars warn and use inert placeholders so the landing page
  still renders instead of crashing.
- `auth.js` — Supabase Auth behind the user shape pages already used
  (`uid`, `email`, `displayName`, `emailVerified`, `providerData`,
  `getIdToken()`, `reload()`), plus `auth.currentUser`,
  `auth.onAuthStateChanged`, `signInWithEmailAndPassword`,
  `createUserWithEmailAndPassword`, `sendEmailVerification` (resend),
  `signInWithGoogle` (OAuth redirect), `signOut`, `updateProfile`.
- `db.js` — Firestore-shaped data layer over the Supabase tables:
  `collection/doc/getDocs/getDoc/addDoc/setDoc/updateDoc/deleteDoc/
  query/orderBy/limit/where/writeBatch/serverTimestamp/increment/
  arrayUnion/arrayRemove`. Paths like
  `users/{uid}/accounts/{id}/trades` map to `trades` with
  `owner_id`/`account_id` filters; typed columns are filled from the
  legacy fields and the full legacy object is kept in `data` jsonb, so
  page field names and shapes are unchanged. Journal day notes keep
  their `yyyy-mm-dd` id. `profiles.subscription`/`credits` client
  writes are dropped (server-written only); `credits: increment(-1)`
  goes through the `decrement_credit()` RPC. Spaces likes resolve
  increment/array ops against the current row and only send
  `likes`/`liked_by` (guard trigger + column grants).
- `storage.js` — `ref/uploadBytes/getDownloadURL` over the private
  `trade-screenshots` bucket, same `users/{uid}/...` paths; download
  URLs are 10-year signed URLs stored on the trade.
- `backend.js` — `{ auth, db, storage, supabase }` handles pages import.
- `authVerification.js` — same rule as before (unconfirmed password
  users blocked, Google never blocked), now accepting both the wrapped
  user and a raw Supabase user. Tests extended.
- `accountData.js` (was `firestoreData.js`) — account clear/delete
  helpers, unchanged behaviour on the new layer.

### Pages/components
- All `firebase/*` imports rewired to `lib/db`, `lib/auth`,
  `lib/storage`, `lib/backend`. Page logic otherwise untouched
  (Dashboard, Trades, DailyJournal, Playbooks, Notebook, Reports,
  Challenges, Backtest, Spaces, AccountSelection, CustomAccount,
  AddTrade, CsvImportModal, Topbar, App shell).
- `Login.jsx` — Supabase refuses sign-in for unconfirmed accounts, so
  the resend-confirmation flow now runs from the
  `auth/email-not-confirmed` error instead of after a sign-in. Google
  is a full-page OAuth redirect to `/dashboard`.
- `Register.jsx` — confirm-password kept; Supabase sends the
  confirmation email itself and returns no session, so the page shows
  the "check your email (and Spam)" notice directly. Existing-email
  signups (empty `identities`) map to "already has an account".
- `SettingsPage.jsx` — profile name via Supabase `updateUser` +
  profile-row mirror; resend verification via Supabase resend.
- `Landing.jsx` — FAQ now says Supabase / row-level security.

### Parked: MT5 and Stripe
- `src/lib/mt5client.js`, `src/lib/mt5.js` — stubs throwing
  "MT5 sync is temporarily unavailable during the migration…".
  `MT5ConnectPage` and `ConnectMT5Modal` show that banner up front;
  account sync buttons surface the same message as an error toast.
  "Sign in with MT5" relied on Firebase custom tokens (no Supabase
  equivalent) and is gone until rebuilt.
- `Pricing.jsx` — checkout parked: Subscribe opens the coming-soon
  dialog and a "Payments temporarily unavailable" notice shows. The
  current subscription still reads from `profiles.subscription`.
- `netlify/functions/mt5.js`, `stripe-checkout.js`,
  `stripe-session.js` — 501 stubs, no `firebase-admin`.
- `netlify/functions/mentor.js` — kept working: verifies the caller's
  Supabase access token against `SUPABASE_URL/auth/v1/user`
  (`SUPABASE_URL`/`SUPABASE_PUBLISHABLE_KEY`, `REACT_APP_` fallbacks).

### Removed
- `firebase` and `firebase-admin` dependencies (nothing imports them).
- `src/firebase.js`, `firebase.json`, `firestore.rules`,
  `storage.rules` (dead config; `main` still has them for rollback).

## Verification (local)
- `CI=true npm test -- --watchAll=false` — 12 tests pass
  (analytics + authVerification, incl. new Supabase-shape cases).
- `CI=true npm run build` — passes, no lint warnings.
- Not verified against the live project: schema is not applied yet
  and no users/data were created there during this work.

## Cutover blockers (in order)
1. **Apply the schema** — merge PR #10 (or apply
   `supabase/migrations/20261228024000_initial_schema.sql` in the SQL
   editor) after confirming the Supabase GitHub integration's
   production-branch/auto-deploy settings, since merging to `main`
   may auto-apply it to the production project.
2. **Auth configuration** in the Supabase dashboard:
   - Email provider on, **Confirm email** on (already verified on).
   - Site URL: `https://journalx.netlify.app`
   - Redirect URLs: `https://journalx.netlify.app/**`,
     `https://journalx.netlify.app/login`,
     `https://journalx.netlify.app/dashboard`, plus the Netlify
     deploy-preview pattern and `http://localhost:3000/**` for local.
   - **Google provider**: create an OAuth client in Google Cloud
     (Web application), authorised redirect URI
     `https://rlntpkecwtylveryqgsq.supabase.co/auth/v1/callback`,
     then paste client ID/secret into Supabase → Authentication →
     Providers → Google. Until then the Google button will error.
   - Optional but recommended: custom SMTP + sender name/domain
     (SPF/DKIM) so confirmation mail stops landing in Spam — the
     built-in sender has the same problem Firebase's did.
3. **Netlify env vars** on journalx (and previews):
   `REACT_APP_SUPABASE_URL=https://rlntpkecwtylveryqgsq.supabase.co`,
   `REACT_APP_SUPABASE_PUBLISHABLE_KEY=<publishable key>`.
   For the mentor function also `SUPABASE_URL`,
   `SUPABASE_PUBLISHABLE_KEY` (or rely on the `REACT_APP_` fallbacks)
   and `ANTHROPIC_API_KEY`. Never add the service-role key to the
   client env.
4. **Verify on a deploy preview** before merging to `main`:
   signed-out registration → confirmation email arrives (check Spam)
   → link confirms → login works; unconfirmed login resends and is
   blocked; Google login returns to `/dashboard`; a default
   "Main Account" is created; add/edit/delete a trade, upload a
   screenshot, day note, playbook, challenge, Spaces post + like;
   MT5 page and Pricing show their parked states without crashing.
5. Merge to `main`, watch journalx, keep the old Firebase build as
   rollback (redeploy previous `main`) until verified. Deleting the
   Firebase project/test users is a separate later decision.

## Rebuilding the parked pieces later
- **MT5**: Netlify function verifying the Supabase access token,
  MetaApi with the server token, writes to `mt5_config` /
  `mt5_credentials` / `trades` with the service-role key (schema
  already has the tables, service-role only). Decide whether
  "sign in with MT5" returns at all (it needs a new account-linking
  design, not custom tokens).
- **Stripe**: checkout/session functions verifying the Supabase token
  and writing `profiles.subscription` with the service-role key, plus
  a Stripe webhook for renewals/cancellations (was already TODO on
  Firebase). Set `REACT_APP_STRIPE_*` and un-park `Pricing.jsx`.

## Behaviour differences to know
- Google sign-in is a full-page redirect, not a popup (Supabase has
  no popup flow); the localStorage account sync on the login page no
  longer runs for Google — the app shell loads/creates accounts from
  Supabase instead, as it already did.
- `writeBatch` is sequential, not atomic across rows. Callers already
  tolerate partial failure (CSV import dedupes on re-import; account
  clear reports skipped collections).
- Screenshot URLs are signed URLs with a 10-year expiry, not
  permanent public URLs.
- No offline persistence (Firestore's IndexedDB cache is gone);
  Supabase reads need network.
- Timestamps come back as `Date` objects instead of Firestore
  `Timestamp`s; the UI already handled both shapes.
