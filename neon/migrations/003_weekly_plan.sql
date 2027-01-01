-- Evolua — migração 003: plano semanal de treinos + tipo de animação por exercício
--
-- Execute no SQL Editor do Neon e clique em "Refresh schema cache" na página
-- Data API. Reexecutar é seguro (idempotente).

alter table public.evolua_exercises
  add column if not exists animation_kind text;

create table if not exists public.evolua_weekly_plans (
  user_id text primary key default (auth.user_id()),
  plan jsonb,
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now()
);

drop trigger if exists evolua_weekly_plans_ts on public.evolua_weekly_plans;
create trigger evolua_weekly_plans_ts
  before insert or update on public.evolua_weekly_plans
  for each row execute function public.evolua_server_ts();

alter table public.evolua_weekly_plans enable row level security;

drop policy if exists evolua_weekly_plans_own on public.evolua_weekly_plans;
create policy evolua_weekly_plans_own on public.evolua_weekly_plans
  for all to authenticated
  using (user_id = (select auth.user_id()))
  with check (user_id = (select auth.user_id()));

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.evolua_weekly_plans from anon;
  end if;
end $$;

grant select, insert, update, delete on public.evolua_weekly_plans to authenticated;
