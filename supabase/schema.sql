-- ════════════════════════════════════════════════════════════════
--  FTG-SL Graduate Platform — Supabase schema
--  Run this whole file once in Supabase → SQL Editor → New query.
-- ════════════════════════════════════════════════════════════════

-- 1. Graduates table ------------------------------------------------
create table if not exists public.graduates (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  reference_code   text not null,

  -- About the person
  full_name        text not null check (char_length(full_name) between 2 and 120),
  gender           text,
  birth_year       int check (birth_year between 1940 and 2015),
  email            text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone            text,
  home_district    text,

  -- Studies in Türkiye (array of objects):
  -- { university, city, level, field, language, scholarship,
  --   start_year, status: graduated|studying|discontinued|transferred,
  --   end_year, stop_reason }
  studies          jsonb not null check (jsonb_typeof(studies) = 'array' and jsonb_array_length(studies) between 1 and 6),
  turkish_level    text,

  -- Where they are now
  current_country  text,
  current_city     text,
  current_status   text,
  organization     text,
  job_title        text,
  sector           text,
  linkedin         text,

  -- Community
  support_areas    text[] default '{}',
  story            text check (char_length(story) <= 2000),
  consent          boolean not null check (consent = true)
);

-- One registration per email address
create unique index if not exists graduates_email_unique on public.graduates (lower(email));
create index if not exists graduates_created_idx on public.graduates (created_at desc);

-- 2. Administrators ----------------------------------------------------
--   Add an admin: create the user in Authentication → Users, then
--   insert into public.admins (user_id) values ('<that user id>');
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- 3. Row-level security ------------------------------------------------
alter table public.graduates enable row level security;
alter table public.admins    enable row level security;

drop policy if exists "public can register"   on public.graduates;
drop policy if exists "admins can read"       on public.graduates;
drop policy if exists "admins can update"     on public.graduates;
drop policy if exists "admins can delete"     on public.graduates;
drop policy if exists "admins see admins"     on public.admins;

-- Anyone (anonymous visitors) may submit a registration — but never read.
create policy "public can register" on public.graduates
  for insert to anon, authenticated with check (consent = true);

create policy "admins can read"   on public.graduates for select to authenticated using (public.is_admin());
create policy "admins can update" on public.graduates for update to authenticated using (public.is_admin());
create policy "admins can delete" on public.graduates for delete to authenticated using (public.is_admin());
create policy "admins see admins" on public.admins    for select to authenticated using (public.is_admin());

-- 4. Public, anonymous statistics (no personal data leaves the DB) ----
create or replace function public.public_stats()
returns jsonb language sql stable security definer set search_path = public as $$
with g as (select * from public.graduates),
s as (select g.id, st from g, jsonb_array_elements(g.studies) st),
top as (
  -- helper rows: (kind, label, people)
  select 'city' kind, st->>'city' label, count(distinct id) c from s where coalesce(st->>'city','') <> '' group by 2
  union all
  select 'uni', st->>'university', count(distinct id) from s where coalesce(st->>'university','') <> '' and coalesce(st->>'level','') <> 'highschool' group by 2
  union all
  select 'year', st->>'end_year', count(distinct id) from s where st->>'status' = 'graduated' and coalesce(st->>'end_year','') <> '' group by 2
  union all
  select 'level', st->>'level', count(distinct id) from s where coalesce(st->>'level','') <> '' group by 2
  union all
  select 'country', current_country, count(*) from g where coalesce(current_country,'') <> '' group by 2
  union all
  select 'occ', current_status, count(*) from g where coalesce(current_status,'') <> '' group by 2
  union all
  select 'sector', sector, count(*) from g where current_status in ('employed','self','public') and coalesce(sector,'') <> '' group by 2
),
ranked as (
  select *, row_number() over (partition by kind order by c desc, label) rn from top
)
select jsonb_build_object(
  'total',        (select count(*) from g),
  'graduated',    (select count(distinct id) from s where st->>'status' = 'graduated'),
  'studying',     (select count(distinct id) from s where st->>'status' = 'studying'),
  'discontinued', (select count(distinct id) from s where st->>'status' = 'discontinued'),
  'universities', (select count(distinct st->>'university') from s where coalesce(st->>'level','') <> 'highschool'),
  'cities',       (select count(distinct st->>'city') from s),
  'countries',    (select count(distinct current_country) from g where coalesce(current_country,'') <> ''),
  'byCity',       coalesce((select jsonb_agg(jsonb_build_object('label',label,'count',c) order by c desc, label) from ranked where kind='city'    and rn <= 12), '[]'),
  'byUniversity', coalesce((select jsonb_agg(jsonb_build_object('label',label,'count',c) order by c desc, label) from ranked where kind='uni'     and rn <= 10), '[]'),
  'byYear',       coalesce((select jsonb_agg(jsonb_build_object('label',label,'count',c) order by label)          from ranked where kind='year'), '[]'),
  'byLevel',      coalesce((select jsonb_agg(jsonb_build_object('label',label,'count',c) order by c desc, label) from ranked where kind='level'   and rn <= 10), '[]'),
  'byCountry',    coalesce((select jsonb_agg(jsonb_build_object('label',label,'count',c) order by c desc, label) from ranked where kind='country' and rn <= 10), '[]'),
  'mapCountries', coalesce((select jsonb_agg(jsonb_build_object('label',label,'count',c) order by c desc, label) from ranked where kind='country'), '[]'),
  'byOccupation', coalesce((select jsonb_agg(jsonb_build_object('label',label,'count',c) order by c desc, label) from ranked where kind='occ'     and rn <= 10), '[]'),
  'bySector',     coalesce((select jsonb_agg(jsonb_build_object('label',label,'count',c) order by c desc, label) from ranked where kind='sector'  and rn <= 8), '[]')
);
$$;

revoke all on function public.public_stats() from public;
grant execute on function public.public_stats() to anon, authenticated;
grant execute on function public.is_admin()     to anon, authenticated;
