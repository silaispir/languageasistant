-- Mochi English schema. Every table is private to its owner via RLS.

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  level text check (level in ('A1','A2','B1','B2','C1','C2')),
  level_tested_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.messages (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  corrections jsonb not null default '[]',
  kind text not null default 'chat' check (kind in ('chat','placement')),
  created_at timestamptz not null default now()
);
create index messages_user_kind_created on public.messages (user_id, kind, created_at desc);

create table public.mistakes (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  wrong text not null,
  correct text not null,
  explanation_tr text not null,
  created_at timestamptz not null default now()
);
create index mistakes_user_created on public.mistakes (user_id, created_at desc);

create table public.tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('placement','grammar')),
  questions jsonb not null,
  answers jsonb,
  score int,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index tests_user_created on public.tests (user_id, created_at desc);

create table public.usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  count int not null default 0,
  primary key (user_id, day)
);

create table public.practice_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);

do $$
declare t text;
begin
  foreach t in array array['profiles','messages','mistakes','tests','usage_daily','practice_days'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
