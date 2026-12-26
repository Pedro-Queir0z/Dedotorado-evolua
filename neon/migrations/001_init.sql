-- Evolua — migração inicial para Neon (Auth + Data API)
--
-- Execute este arquivo no SQL Editor do Neon e depois clique em
-- "Refresh schema cache" na página Data API do console.
--
-- Segurança: todas as tabelas têm Row Level Security (RLS). Cada usuário
-- autenticado só lê e escreve linhas cujo `user_id` é o seu próprio id
-- (extraído do JWT via auth.user_id()).

-- ---------------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------------

-- Timestamp do servidor para o cursor de sincronização incremental.
create or replace function public.evolua_server_ts()
returns trigger
language plpgsql
as $$
begin
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table if not exists public.evolua_profiles (
  user_id text primary key default (auth.user_id()),
  name text not null default 'Atleta',
  weekly_goal integer not null default 5 check (weekly_goal between 1 and 7),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now()
);

create table if not exists public.evolua_exercises (
  user_id text not null default (auth.user_id()),
  id text not null,
  group_id text not null,
  name text not null,
  equipment text not null default 'Livre',
  is_custom boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.evolua_strength_sessions (
  user_id text not null default (auth.user_id()),
  id text not null,
  exercise_id text not null,
  session_date text not null check (session_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  sets jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.evolua_cardio_sessions (
  user_id text not null default (auth.user_id()),
  id text not null,
  modality_id text not null,
  session_date text not null check (session_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  duration_min integer not null check (duration_min > 0),
  distance_km numeric(8, 2) not null check (distance_km >= 0),
  calories integer,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Índices para a consulta incremental por usuário.
create index if not exists evolua_exercises_sync_idx
  on public.evolua_exercises (user_id, server_updated_at);
create index if not exists evolua_strength_sync_idx
  on public.evolua_strength_sessions (user_id, server_updated_at);
create index if not exists evolua_cardio_sync_idx
  on public.evolua_cardio_sessions (user_id, server_updated_at);

-- ---------------------------------------------------------------------------
-- Triggers de `server_updated_at`
-- ---------------------------------------------------------------------------

drop trigger if exists evolua_profiles_ts on public.evolua_profiles;
create trigger evolua_profiles_ts
  before insert or update on public.evolua_profiles
  for each row execute function public.evolua_server_ts();

drop trigger if exists evolua_exercises_ts on public.evolua_exercises;
create trigger evolua_exercises_ts
  before insert or update on public.evolua_exercises
  for each row execute function public.evolua_server_ts();

drop trigger if exists evolua_strength_ts on public.evolua_strength_sessions;
create trigger evolua_strength_ts
  before insert or update on public.evolua_strength_sessions
  for each row execute function public.evolua_server_ts();

drop trigger if exists evolua_cardio_ts on public.evolua_cardio_sessions;
create trigger evolua_cardio_ts
  before insert or update on public.evolua_cardio_sessions
  for each row execute function public.evolua_server_ts();

-- ---------------------------------------------------------------------------
-- Row Level Security (isolamento por usuário)
-- ---------------------------------------------------------------------------

alter table public.evolua_profiles enable row level security;
alter table public.evolua_exercises enable row level security;
alter table public.evolua_strength_sessions enable row level security;
alter table public.evolua_cardio_sessions enable row level security;

drop policy if exists evolua_profiles_own on public.evolua_profiles;
create policy evolua_profiles_own on public.evolua_profiles
  for all to authenticated
  using (user_id = (select auth.user_id()))
  with check (user_id = (select auth.user_id()));

drop policy if exists evolua_exercises_own on public.evolua_exercises;
create policy evolua_exercises_own on public.evolua_exercises
  for all to authenticated
  using (user_id = (select auth.user_id()))
  with check (user_id = (select auth.user_id()));

drop policy if exists evolua_strength_own on public.evolua_strength_sessions;
create policy evolua_strength_own on public.evolua_strength_sessions
  for all to authenticated
  using (user_id = (select auth.user_id()))
  with check (user_id = (select auth.user_id()));

drop policy if exists evolua_cardio_own on public.evolua_cardio_sessions;
create policy evolua_cardio_own on public.evolua_cardio_sessions
  for all to authenticated
  using (user_id = (select auth.user_id()))
  with check (user_id = (select auth.user_id()));

-- ---------------------------------------------------------------------------
-- Permissões do Data API
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.evolua_profiles, public.evolua_exercises,
      public.evolua_strength_sessions, public.evolua_cardio_sessions from anon;
  end if;
end $$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.evolua_profiles,
  public.evolua_exercises,
  public.evolua_strength_sessions,
  public.evolua_cardio_sessions
to authenticated;
