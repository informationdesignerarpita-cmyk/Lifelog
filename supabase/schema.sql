-- Life Log v2: run once in Supabase → SQL Editor.
-- Every table: one row per item, owned by the signed-in user. Row-level security means
-- only that user can read or write their rows. server_updated_at is set here, for sync.

create or replace function public.set_server_updated_at() returns trigger
language plpgsql set search_path = '' as $$ begin new.server_updated_at = now(); return new; end $$;

create table if not exists public.days (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,                       -- India date, YYYY-MM-DD
  apps_sent int not null default 0,
  cs_steps int not null default 0,
  exercise boolean not null default false,
  posted boolean not null default false,
  updated_at text not null, deleted boolean not null default false,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.applications (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  company text not null default '', role text not null default '', url text not null default '',
  stage text not null check (stage in ('wishlist','applied','replied','interview','offer','rejected')),
  closes_on date, applied_on date, replied_on date, interview_on date, offer_on date, rejected_on date,
  updated_at text not null, deleted boolean not null default false,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.case_studies (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  title text not null, position double precision not null default 0,
  steps jsonb not null default '[]',
  updated_at text not null, deleted boolean not null default false,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.big_days (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  date date not null, text text not null,
  updated_at text not null, deleted boolean not null default false,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.settings (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,                       -- always 'me'
  name text not null default '', deadline date not null,
  targets jsonb not null, last_export_at text,
  updated_at text not null, deleted boolean not null default false,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

do $$
declare t text;
begin
  foreach t in array array['days','applications','case_studies','big_days','settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated
                    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('drop trigger if exists stamp on public.%I', t);
    execute format('create trigger stamp before insert or update on public.%I
                    for each row execute function public.set_server_updated_at()', t);
    execute format('create index if not exists %I on public.%I (user_id, server_updated_at)', t || '_pull', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
