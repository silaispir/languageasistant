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

-- Explicit API access for signed-in users (RLS above still limits them to their own rows).
-- Needed when the project was created without "Grant API access to new tables automatically".
grant usage on schema public to authenticated;
grant select, insert, update, delete
  on public.profiles, public.messages, public.mistakes, public.tests, public.usage_daily, public.practice_days
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Atomic daily quota bump. Runs as the caller, so RLS still applies.
create or replace function public.bump_usage(p_day date, p_amount int default 1)
returns int
language sql
security invoker
set search_path = public
as $$
  insert into public.usage_daily (user_id, day, count)
  values (auth.uid(), p_day, p_amount)
  on conflict (user_id, day) do update set count = public.usage_daily.count + excluded.count
  returning count;
$$;

-- Saves one chat/placement turn in a single transaction:
-- both messages, mistakes (chat only), +1 usage, practice day.
create or replace function public.save_turn(
  p_kind text,
  p_user_text text,
  p_reply text,
  p_corrections jsonb,
  p_day date
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into public.messages (user_id, role, content, corrections, kind)
  values
    (auth.uid(), 'user', p_user_text, '[]'::jsonb, p_kind),
    (auth.uid(), 'assistant', p_reply, coalesce(p_corrections, '[]'::jsonb), p_kind);

  if p_kind = 'chat' then
    insert into public.mistakes (user_id, category, wrong, correct, explanation_tr)
    select auth.uid(), c->>'category', c->>'wrong', c->>'correct', c->>'explanation_tr'
    from jsonb_array_elements(coalesce(p_corrections, '[]'::jsonb)) as c;
  end if;

  perform public.bump_usage(p_day, 1);

  insert into public.practice_days (user_id, day)
  values (auth.uid(), p_day)
  on conflict do nothing;
end;
$$;

grant execute on function public.bump_usage(date, int) to authenticated;
grant execute on function public.save_turn(text, text, text, jsonb, date) to authenticated;
