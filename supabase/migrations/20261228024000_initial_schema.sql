-- Forge Journal — initial Supabase schema (migration foundation, 2026-12-28)
--
-- Mirrors the Firestore shapes used by the app today:
--   users/{uid}                                  -> public.profiles
--   users/{uid}/accounts/{accountId}             -> public.accounts
--   .../accounts/{id}/trades                     -> public.trades
--   .../accounts/{id}/notes    (Notebook page)   -> public.notes
--   .../accounts/{id}/journal  (day notes)       -> public.journal_entries
--   .../accounts/{id}/playbooks                  -> public.playbooks
--   .../accounts/{id}/challenges                 -> public.challenges
--   .../accounts/{id}/challengePayouts           -> public.challenge_payouts
--   .../accounts/{id}/backtests                  -> public.backtests
--   spaces/{postId}                              -> public.spaces_posts
--   mt5Config/secrets, mt5Credentials/{uid}_{login}
--                                                -> public.mt5_config,
--                                                   public.mt5_credentials
--   users/{uid}/trades (legacy, account-less)    -> public.trades with
--                                                   account_id null
--
-- Design notes
-- * Typed columns for ids, owners, foreign keys, money and timestamps;
--   a `data jsonb` column on every app table keeps any schemaless fields
--   the Firestore documents carried, so the import loses nothing.
-- * `legacy_id` keeps the old Firestore document id for traceability and
--   idempotent re-import.
-- * RLS is enabled on every table. App tables are owner-only, mirroring
--   firestore.rules, including the rule that email/password users must
--   have confirmed their email (Google users arrive confirmed).
-- * mt5_config / mt5_credentials have RLS on and NO policies: only the
--   service role (Netlify functions) can touch them, exactly like the
--   Firestore rules denying client access.
-- * profiles.subscription is server-written only (Stripe function) and
--   profiles.credits can only be spent via public.decrement_credit().

-- gen_random_uuid() is built into Postgres 13+; no extension needed.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- True when the caller is signed in and allowed to use the app:
-- email/password users must have confirmed their email; users whose
-- identity comes from another provider (Google) are already confirmed
-- by that provider. Mirrors signedIn() in firestore.rules.
-- (With Supabase email confirmation switched on, unconfirmed users get
-- no session at all; this is defence in depth if that setting changes.)
create or replace function public.is_verified_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = auth.uid()
      and (
        u.email_confirmed_at is not null
        or exists (
          select 1
          from auth.identities i
          where i.user_id = u.id
            and i.provider <> 'email'
        )
      )
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (users/{uid}: displayName, notifications, subscription, credits)
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  notifications jsonb not null default
    '{"dailySummary": true, "tradeAlerts": true, "challengeReminders": true}'::jsonb,
  -- Written only by the Stripe server function (service role).
  subscription jsonb,
  -- AI mentor credits; spent only via decrement_credit() below.
  credits integer not null default 0 check (credits >= 0),
  legacy_firebase_uid text unique,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create the profile row automatically when an auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Spend one mentor credit. The only client path that may change credits,
-- and only ever by -1, never below zero (mirrors firestore.rules).
create or replace function public.decrement_credit()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  remaining integer;
begin
  if not public.is_verified_user() then
    raise exception 'not allowed';
  end if;
  update public.profiles
     set credits = credits - 1
   where id = auth.uid()
     and credits > 0
  returning credits into remaining;
  if remaining is null then
    raise exception 'no credits remaining';
  end if;
  return remaining;
end;
$$;

-- ---------------------------------------------------------------------------
-- Journal accounts (users/{uid}/accounts)
-- name, broker, starting_balance, current_balance, leverage,
-- profitCalculation, connectionType, createdBy
-- ---------------------------------------------------------------------------

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  legacy_id text,
  name text not null default 'Main Account',
  broker text,
  currency text,
  starting_balance numeric not null default 10000,
  current_balance numeric not null default 10000,
  leverage numeric not null default 100,
  profit_calculation text default 'FIFO',
  connection_type text default 'manual',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index accounts_owner_legacy_id_key
  on public.accounts (owner_id, legacy_id)
  where legacy_id is not null;
create index accounts_owner_idx on public.accounts (owner_id, created_at);

create trigger accounts_set_updated_at
  before update on public.accounts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Playbooks (created before trades: trades.playbook_id references it)
-- name, description, market, timeframe, riskPerTrade, entryCriteria,
-- exitCriteria, rules[], color, icon, shared
-- ---------------------------------------------------------------------------

create table public.playbooks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete cascade,
  legacy_id text,
  name text not null default '',
  description text default '',
  market text default '',
  timeframe text default '',
  -- App stores this as number or "" depending on the form; keep the raw
  -- value in data and the parsed number here when present.
  risk_per_trade numeric,
  entry_criteria text default '',
  exit_criteria text default '',
  rules jsonb not null default '[]'::jsonb,
  color text,
  icon text default 'target',
  shared boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index playbooks_owner_legacy_id_key
  on public.playbooks (owner_id, legacy_id)
  where legacy_id is not null;
create index playbooks_account_idx on public.playbooks (account_id);

create trigger playbooks_set_updated_at
  before update on public.playbooks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Trades
-- pair, direction, status, entry, exit, stopLoss, takeProfit, pnl, rr,
-- lotSize, openDateTime, closeDateTime, playbookId, playbook, strategy,
-- notes, screenshotUrl, rating, reviewed, source, confluences[],
-- mistakes[], playbookRules, playbookChecks
-- ---------------------------------------------------------------------------

create table public.trades (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  -- Nullable for the legacy account-less users/{uid}/trades documents.
  account_id uuid references public.accounts (id) on delete cascade,
  legacy_id text,
  pair text not null default '',
  direction text not null default 'Long',
  status text not null default 'executed',
  entry numeric,
  exit numeric,
  stop_loss numeric,
  take_profit numeric,
  pnl numeric not null default 0,
  -- App stores rr as a number, a numeric string, or "" — raw value stays
  -- in data; this is the parsed number when there is one.
  rr numeric,
  lot_size numeric,
  open_at timestamptz,
  close_at timestamptz,
  playbook_id uuid references public.playbooks (id) on delete set null,
  playbook text default '',
  strategy text default '',
  notes text default '',
  screenshot_url text default '',
  rating integer not null default 0,
  reviewed boolean not null default false,
  source text,
  confluences jsonb not null default '[]'::jsonb,
  mistakes jsonb not null default '[]'::jsonb,
  playbook_rules jsonb not null default '[]'::jsonb,
  playbook_checks jsonb not null default '[]'::jsonb,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index trades_owner_legacy_id_key
  on public.trades (owner_id, legacy_id)
  where legacy_id is not null;
create index trades_account_open_idx
  on public.trades (account_id, open_at desc);
create index trades_owner_open_idx
  on public.trades (owner_id, open_at desc);

create trigger trades_set_updated_at
  before update on public.trades
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Notes (Notebook page): content, tag, priority, date, isPinned
-- ---------------------------------------------------------------------------

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete cascade,
  legacy_id text,
  content text not null default '',
  tag text not null default 'other',
  priority text not null default 'medium',
  note_date timestamptz,
  is_pinned boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index notes_owner_legacy_id_key
  on public.notes (owner_id, legacy_id)
  where legacy_id is not null;
create index notes_account_idx on public.notes (account_id, created_at desc);

create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Journal day entries (accounts/{id}/journal/{yyyy-mm-dd}):
-- date, note, reviewed, plan{watchlist,economic,bias,levels,gameplan},
-- recap{overall,plusMinus}
-- ---------------------------------------------------------------------------

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete cascade,
  legacy_id text,
  entry_date date not null,
  note text default '',
  reviewed boolean not null default false,
  plan jsonb not null default '{}'::jsonb,
  recap jsonb not null default '{}'::jsonb,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (account_id, entry_date)
);

create index journal_entries_account_date_idx
  on public.journal_entries (account_id, entry_date desc);

create trigger journal_entries_set_updated_at
  before update on public.journal_entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Challenges + payouts
-- title, description, type, target, startDate, endDate, reward,
-- completed, archived / challengeId, challengeTitle, reward, paidAt
-- ---------------------------------------------------------------------------

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete cascade,
  legacy_id text,
  title text not null default '',
  description text default '',
  type text not null default 'streak',
  target numeric,
  start_date date,
  end_date date,
  reward text default '',
  completed boolean not null default false,
  archived boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index challenges_owner_legacy_id_key
  on public.challenges (owner_id, legacy_id)
  where legacy_id is not null;
create index challenges_account_idx on public.challenges (account_id);

create trigger challenges_set_updated_at
  before update on public.challenges
  for each row execute function public.set_updated_at();

create table public.challenge_payouts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete cascade,
  challenge_id uuid references public.challenges (id) on delete set null,
  legacy_id text,
  challenge_title text default '',
  reward text default '',
  paid_at timestamptz,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index challenge_payouts_owner_legacy_id_key
  on public.challenge_payouts (owner_id, legacy_id)
  where legacy_id is not null;
create index challenge_payouts_account_idx
  on public.challenge_payouts (account_id);

create trigger challenge_payouts_set_updated_at
  before update on public.challenge_payouts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Backtests. Saved runs live in localStorage today
-- (forgexSavedBacktests) and "backtests" is only listed as a clearable
-- account collection, so this table is deliberately loose: it gives
-- saved runs a real home without inventing a shape the app does not use.
-- ---------------------------------------------------------------------------

create table public.backtests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete cascade,
  legacy_id text,
  name text default '',
  symbol text default '',
  strategy text default '',
  params jsonb not null default '{}'::jsonb,
  results jsonb not null default '{}'::jsonb,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index backtests_owner_legacy_id_key
  on public.backtests (owner_id, legacy_id)
  where legacy_id is not null;
create index backtests_account_idx on public.backtests (account_id);

create trigger backtests_set_updated_at
  before update on public.backtests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Spaces (community feed): content (<=280), userId, userName, likes, likedBy[]
-- ---------------------------------------------------------------------------

create table public.spaces_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  legacy_id text,
  content text not null check (char_length(content) between 1 and 280),
  user_name text default '',
  likes integer not null default 0 check (likes >= 0),
  liked_by uuid[] not null default '{}',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index spaces_posts_created_idx
  on public.spaces_posts (created_at desc);

create trigger spaces_posts_set_updated_at
  before update on public.spaces_posts
  for each row execute function public.set_updated_at();

-- A like toggle may only add/remove the caller's own id and move the
-- counter by exactly one; content and author are immutable. This is the
-- Firestore spaces update rule, which RLS alone cannot express.
create or replace function public.guard_spaces_post_update()
returns trigger
language plpgsql
as $$
begin
  if new.author_id <> old.author_id
     or new.content <> old.content
     or new.user_name <> old.user_name
     or new.legacy_id is distinct from old.legacy_id
     or new.data <> old.data
     or new.created_at <> old.created_at then
    raise exception 'only likes may change on a spaces post';
  end if;
  if auth.uid() = any (old.liked_by) and not (auth.uid() = any (new.liked_by)) then
    if new.likes <> old.likes - 1 then
      raise exception 'like count must decrease by one when unliking';
    end if;
  elsif not (auth.uid() = any (old.liked_by)) and auth.uid() = any (new.liked_by) then
    if new.likes <> old.likes + 1 then
      raise exception 'like count must increase by one when liking';
    end if;
  else
    raise exception 'a like toggle must add or remove your own id';
  end if;
  if (select count(*) from unnest(new.liked_by)) <>
     (select count(distinct x) from unnest(new.liked_by) as x) then
    raise exception 'liked_by must not contain duplicates';
  end if;
  return new;
end;
$$;

create trigger spaces_posts_guard_update
  before update on public.spaces_posts
  for each row execute function public.guard_spaces_post_update();

-- ---------------------------------------------------------------------------
-- MT5 server-only tables. RLS enabled, no policies below: clients get
-- nothing, the service role (Netlify mt5 function) bypasses RLS.
-- mt5Config/secrets { metaapiToken } -> mt5_config row id = 'secrets'
-- mt5Credentials/{uid}_{login} { uid, server, login, txId, accountId,
--                                verified, updatedAt }
-- ---------------------------------------------------------------------------

create table public.mt5_config (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger mt5_config_set_updated_at
  before update on public.mt5_config
  for each row execute function public.set_updated_at();

create table public.mt5_credentials (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  login text not null,
  server text,
  tx_id text,
  metaapi_account_id text,
  verified boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, login)
);

create trigger mt5_credentials_set_updated_at
  before update on public.mt5_credentials
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.playbooks enable row level security;
alter table public.trades enable row level security;
alter table public.notes enable row level security;
alter table public.journal_entries enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_payouts enable row level security;
alter table public.backtests enable row level security;
alter table public.spaces_posts enable row level security;
alter table public.mt5_config enable row level security;
alter table public.mt5_credentials enable row level security;

-- Profiles: own row only. Column grants below stop the client writing
-- subscription/credits/legacy_firebase_uid directly.
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid() and public.is_verified_user());
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and public.is_verified_user());
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid() and public.is_verified_user())
  with check (id = auth.uid() and public.is_verified_user());
create policy profiles_delete_own on public.profiles
  for delete to authenticated
  using (id = auth.uid() and public.is_verified_user());

revoke insert, update on public.profiles from authenticated;
grant insert (id, email, display_name, notifications, data)
  on public.profiles to authenticated;
grant update (display_name, notifications, data, updated_at)
  on public.profiles to authenticated;

-- Owner-only app tables. The account_id, when set, must also belong to
-- the caller, so a row can never be attached to someone else's account.
create policy accounts_all_own on public.accounts
  for all to authenticated
  using (owner_id = auth.uid() and public.is_verified_user())
  with check (owner_id = auth.uid() and public.is_verified_user());

create policy playbooks_all_own on public.playbooks
  for all to authenticated
  using (owner_id = auth.uid() and public.is_verified_user())
  with check (
    owner_id = auth.uid()
    and public.is_verified_user()
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.owner_id = auth.uid()))
  );

create policy trades_all_own on public.trades
  for all to authenticated
  using (owner_id = auth.uid() and public.is_verified_user())
  with check (
    owner_id = auth.uid()
    and public.is_verified_user()
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.owner_id = auth.uid()))
    and (playbook_id is null or exists (
      select 1 from public.playbooks p
      where p.id = playbook_id and p.owner_id = auth.uid()))
  );

create policy notes_all_own on public.notes
  for all to authenticated
  using (owner_id = auth.uid() and public.is_verified_user())
  with check (
    owner_id = auth.uid()
    and public.is_verified_user()
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.owner_id = auth.uid()))
  );

create policy journal_entries_all_own on public.journal_entries
  for all to authenticated
  using (owner_id = auth.uid() and public.is_verified_user())
  with check (
    owner_id = auth.uid()
    and public.is_verified_user()
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.owner_id = auth.uid()))
  );

create policy challenges_all_own on public.challenges
  for all to authenticated
  using (owner_id = auth.uid() and public.is_verified_user())
  with check (
    owner_id = auth.uid()
    and public.is_verified_user()
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.owner_id = auth.uid()))
  );

create policy challenge_payouts_all_own on public.challenge_payouts
  for all to authenticated
  using (owner_id = auth.uid() and public.is_verified_user())
  with check (
    owner_id = auth.uid()
    and public.is_verified_user()
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.owner_id = auth.uid()))
    and (challenge_id is null or exists (
      select 1 from public.challenges c
      where c.id = challenge_id and c.owner_id = auth.uid()))
  );

create policy backtests_all_own on public.backtests
  for all to authenticated
  using (owner_id = auth.uid() and public.is_verified_user())
  with check (
    owner_id = auth.uid()
    and public.is_verified_user()
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.owner_id = auth.uid()))
  );

-- Spaces: signed-in (verified) users read all posts, post as themselves
-- starting at zero likes, like/unlike via the guard trigger, and only
-- the author deletes. Mirrors the Firestore spaces rules.
create policy spaces_posts_select_signed_in on public.spaces_posts
  for select to authenticated
  using (public.is_verified_user());
create policy spaces_posts_insert_own on public.spaces_posts
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.is_verified_user()
    and likes = 0
    and liked_by = '{}'
  );
create policy spaces_posts_update_likes on public.spaces_posts
  for update to authenticated
  using (public.is_verified_user())
  with check (public.is_verified_user());
create policy spaces_posts_delete_author on public.spaces_posts
  for delete to authenticated
  using (author_id = auth.uid() and public.is_verified_user());

revoke update on public.spaces_posts from authenticated;
grant update (likes, liked_by, updated_at)
  on public.spaces_posts to authenticated;

-- mt5_config and mt5_credentials intentionally get NO policies:
-- service role only.

-- ---------------------------------------------------------------------------
-- Storage: trade screenshots.
-- Firebase paths were users/{uid}/accounts/{accountId}/trades/{file};
-- the Supabase bucket keeps the same shape, so the second folder is the
-- owner's auth uid, which is what these policies check.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('trade-screenshots', 'trade-screenshots', false)
on conflict (id) do nothing;

create policy trade_screenshots_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.is_verified_user()
  );
create policy trade_screenshots_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.is_verified_user()
  );
create policy trade_screenshots_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.is_verified_user()
  )
  with check (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.is_verified_user()
  );
create policy trade_screenshots_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.is_verified_user()
  );
