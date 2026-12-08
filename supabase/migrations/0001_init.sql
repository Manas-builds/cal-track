-- Cut Tracker schema. Every row belongs to one user and is protected by RLS.

create type meal as enum ('breakfast', 'lunch', 'dinner', 'snacks');
create type entry_source as enum ('library', 'custom', 'ai_text', 'ai_photo', 'barcode', 'history');

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  onboarded boolean not null default false,
  kcal_target int not null default 1900,
  protein_target numeric not null default 150,
  maintenance int not null default 2295,
  baseline jsonb,
  activity jsonb,
  goal jsonb,
  plan jsonb,
  updated_at timestamptz not null default now()
);

create table public.log_entries (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  meal meal not null,
  name text not null check (char_length(name) <= 120),
  portion text not null default '',
  multiplier numeric not null default 1,
  kcal numeric not null check (kcal >= 0),
  protein numeric not null check (protein >= 0),
  carbs numeric,
  fat numeric,
  source entry_source not null default 'custom',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index log_entries_user_date on public.log_entries (user_id, date);
create index log_entries_user_updated on public.log_entries (user_id, updated_at);

create table public.day_stats (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  weight_kg numeric,
  waist_cm numeric,
  steps int,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.food_history (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  name text not null,
  portion text not null default '',
  kcal numeric not null,
  protein numeric not null,
  carbs numeric,
  fat numeric,
  uses int not null default 1,
  last_used_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, key)
);

-- Row-level security: a user can only see and change their own rows.
alter table public.profiles enable row level security;
alter table public.log_entries enable row level security;
alter table public.day_stats enable row level security;
alter table public.food_history enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own entries" on public.log_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own day stats" on public.day_stats
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own history" on public.food_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
