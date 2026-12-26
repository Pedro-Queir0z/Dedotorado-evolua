-- Evolua — migração 002: perfis públicos, seguidos e estatísticas de ranking
--
-- Execute no SQL Editor do Neon e depois clique em "Refresh schema cache"
-- na página Data API. Reexecutar é seguro (idempotente).

-- ---------------------------------------------------------------------------
-- Perfis: campos públicos para busca e ranking
-- ---------------------------------------------------------------------------

alter table public.evolua_profiles
  add column if not exists username text,
  add column if not exists display_name text,
  add column if not exists avatar_color text not null default '#D4F56A';

create unique index if not exists evolua_profiles_username_unique
  on public.evolua_profiles (lower(username))
  where username is not null;

-- Leitura pública de nomes de usuário entre contas autenticadas; escrita só do dono.
drop policy if exists evolua_profiles_own on public.evolua_profiles;
create policy evolua_profiles_read_auth on public.evolua_profiles
  for select to authenticated
  using (true);
create policy evolua_profiles_modify_own on public.evolua_profiles
  for all to authenticated
  using (user_id = (select auth.user_id()))
  with check (user_id = (select auth.user_id()));

-- ---------------------------------------------------------------------------
-- Estatísticas agregadas por período (visíveis para ranking; só o dono escreve)
-- ---------------------------------------------------------------------------

create table if not exists public.evolua_user_stats (
  user_id text primary key default (auth.user_id()),
  username text,
  display_name text,
  avatar_color text not null default '#D4F56A',
  day_points integer not null default 0,
  week_points integer not null default 0,
  month_points integer not null default 0,
  year_points integer not null default 0,
  day_volume_kg numeric(12, 2) not null default 0,
  week_volume_kg numeric(12, 2) not null default 0,
  month_volume_kg numeric(12, 2) not null default 0,
  year_volume_kg numeric(12, 2) not null default 0,
  day_cardio_min integer not null default 0,
  week_cardio_min integer not null default 0,
  month_cardio_min integer not null default 0,
  year_cardio_min integer not null default 0,
  day_active_days integer not null default 0,
  week_active_days integer not null default 0,
  month_active_days integer not null default 0,
  year_active_days integer not null default 0,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_trained_date text,
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now()
);

drop trigger if exists evolua_user_stats_ts on public.evolua_user_stats;
create trigger evolua_user_stats_ts
  before insert or update on public.evolua_user_stats
  for each row execute function public.evolua_server_ts();

create index if not exists evolua_user_stats_username_idx
  on public.evolua_user_stats (lower(username));
create index if not exists evolua_user_stats_week_idx
  on public.evolua_user_stats (week_points desc);
create index if not exists evolua_user_stats_year_idx
  on public.evolua_user_stats (year_points desc);

alter table public.evolua_user_stats enable row level security;

drop policy if exists evolua_user_stats_read on public.evolua_user_stats;
create policy evolua_user_stats_read on public.evolua_user_stats
  for select to authenticated
  using (true);

drop policy if exists evolua_user_stats_write_own on public.evolua_user_stats;
create policy evolua_user_stats_write_own on public.evolua_user_stats
  for insert to authenticated
  with check (user_id = (select auth.user_id()));
create policy evolua_user_stats_update_own on public.evolua_user_stats
  for update to authenticated
  using (user_id = (select auth.user_id()))
  with check (user_id = (select auth.user_id()));

-- ---------------------------------------------------------------------------
-- Seguidos / amigos
-- ---------------------------------------------------------------------------

create table if not exists public.evolua_follows (
  follower_id text not null default (auth.user_id()),
  followed_id text not null,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);

alter table public.evolua_follows enable row level security;

drop policy if exists evolua_follows_read on public.evolua_follows;
create policy evolua_follows_read on public.evolua_follows
  for select to authenticated
  using (follower_id = (select auth.user_id()) or followed_id = (select auth.user_id()));

drop policy if exists evolua_follows_insert_own on public.evolua_follows;
create policy evolua_follows_insert_own on public.evolua_follows
  for insert to authenticated
  with check (follower_id = (select auth.user_id()));

drop policy if exists evolua_follows_delete_own on public.evolua_follows;
create policy evolua_follows_delete_own on public.evolua_follows
  for delete to authenticated
  using (follower_id = (select auth.user_id()));

-- ---------------------------------------------------------------------------
-- Permissões do Data API
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.evolua_user_stats, public.evolua_follows from anon;
  end if;
end $$;

grant select, insert, update, delete on public.evolua_user_stats, public.evolua_follows to authenticated;
