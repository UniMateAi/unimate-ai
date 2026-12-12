-- Run this in Supabase (safe to run again after updates): SQL Editor -> New query -> paste -> Run.
-- One row per student holding their whole tracker as JSON.

create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

-- Each student can only see and change their own row.
drop policy if exists "read own data" on public.user_data;
create policy "read own data" on public.user_data
  for select using (auth.uid() = user_id);
drop policy if exists "insert own data" on public.user_data;
create policy "insert own data" on public.user_data
  for insert with check (auth.uid() = user_id);
drop policy if exists "update own data" on public.user_data;
create policy "update own data" on public.user_data
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------
-- Part 2: leaderboards, study groups, shared question sets.
-- Safe to run again: it only creates what's missing.
-- ---------------------------------------------------------------

-- What other students can see about you (name, uni, XP). Nothing private.
create table if not exists public.public_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  uni text not null default '',
  degrees text[] not null default '{}',
  year int not null default 1,
  xp_total int not null default 0,
  week_key text not null default '',
  week_xp int not null default 0,
  correct int not null default 0,
  answered int not null default 0,
  study_seconds int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.public_profiles enable row level security;
drop policy if exists "logged-in users can see profiles" on public.public_profiles;
create policy "logged-in users can see profiles" on public.public_profiles for select to authenticated using (true);
drop policy if exists "insert own profile" on public.public_profiles;
create policy "insert own profile" on public.public_profiles for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "update own profile" on public.public_profiles;
create policy "update own profile" on public.public_profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists public_profiles_week on public.public_profiles (week_key, week_xp desc);
create index if not exists public_profiles_total on public.public_profiles (xp_total desc);
-- Speed Race leaderboard
alter table public.public_profiles add column if not exists race_answered int not null default 0;
alter table public.public_profiles add column if not exists race_correct int not null default 0;
alter table public.public_profiles add column if not exists races_won int not null default 0;

create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  unit_code text not null default '',
  uni text not null default '',
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.study_groups enable row level security;
drop policy if exists "see groups" on public.study_groups;
create policy "see groups" on public.study_groups for select to authenticated using (true);
drop policy if exists "create groups" on public.study_groups;
create policy "create groups" on public.study_groups for insert to authenticated with check (auth.uid() = created_by);
drop policy if exists "delete own groups" on public.study_groups;
create policy "delete own groups" on public.study_groups for delete to authenticated using (auth.uid() = created_by);

create table if not exists public.group_members (
  group_id uuid not null references public.study_groups (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
alter table public.group_members enable row level security;
drop policy if exists "see members" on public.group_members;
create policy "see members" on public.group_members for select to authenticated using (true);
drop policy if exists "join groups" on public.group_members;
create policy "join groups" on public.group_members for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "leave groups" on public.group_members;
create policy "leave groups" on public.group_members for delete to authenticated using (auth.uid() = user_id);

create table if not exists public.shared_sets (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.study_groups (id) on delete cascade,
  unit_code text not null default '',
  uni text not null default '',
  title text not null default '',
  questions jsonb not null default '[]'::jsonb,
  author uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null default '',
  created_at timestamptz not null default now()
);
alter table public.shared_sets enable row level security;
drop policy if exists "see shared sets" on public.shared_sets;
create policy "see shared sets" on public.shared_sets for select to authenticated using (true);
drop policy if exists "share own sets" on public.shared_sets;
create policy "share own sets" on public.shared_sets for insert to authenticated with check (auth.uid() = author);
drop policy if exists "delete own shared sets" on public.shared_sets;
create policy "delete own shared sets" on public.shared_sets for delete to authenticated using (auth.uid() = author);

-- ---------- Premium (written only by the server via Stripe webhooks) ----------
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  status text not null default 'none',
  interval text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
drop policy if exists "see own subscription" on public.subscriptions;
create policy "see own subscription" on public.subscriptions for select to authenticated using (auth.uid() = user_id);
-- No insert/update policies on purpose: users can't make themselves Premium.

-- ---------- AI upload counts for the free plan (written only by the server) ----------
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  week_key text not null,
  uploads int not null default 0,
  primary key (user_id, week_key)
);
alter table public.ai_usage enable row level security;
drop policy if exists "see own usage" on public.ai_usage;
create policy "see own usage" on public.ai_usage for select to authenticated using (auth.uid() = user_id);
