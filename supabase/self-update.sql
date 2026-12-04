-- ════════════════════════════════════════════════════════════════
--  Self-service updates: a graduate opens and edits their own record
--  with their email address + reference code (page #update).
--  Run after schema.sql. Safe to run again.
-- ════════════════════════════════════════════════════════════════

alter table public.graduates add column if not exists updated_at timestamptz;

-- Failed look-ups, to stop anyone guessing reference codes.
-- Nobody can read or write this table directly (RLS on, no policies).
create table if not exists public.lookup_attempts (
  id    bigserial primary key,
  email text not null,
  at    timestamptz not null default now()
);
alter table public.lookup_attempts enable row level security;
create index if not exists lookup_attempts_email_at on public.lookup_attempts (email, at desc);
revoke all on table public.lookup_attempts from anon, authenticated;
revoke all on sequence public.lookup_attempts_id_seq from anon, authenticated;

-- Internal: find the record for (email, code). Max 10 failed tries per email per hour.
create or replace function public._find_registration(p_email text, p_code text)
returns public.graduates language plpgsql security definer set search_path = public as $$
declare
  g public.graduates;
  e text := lower(trim(coalesce(p_email, '')));
begin
  delete from public.lookup_attempts where at < now() - interval '1 day';
  if (select count(*) from public.lookup_attempts where email = e and at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many_attempts';
  end if;
  select * into g from public.graduates
   where lower(email) = e and upper(reference_code) = upper(trim(coalesce(p_code, '')));
  if g.id is null then
    insert into public.lookup_attempts (email) values (e);
  end if;
  return g;
end $$;

-- Public: returns the person's own record (or null if email/code don't match).
create or replace function public.get_registration(p_email text, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.graduates;
begin
  g := public._find_registration(p_email, p_code);
  if g.id is null then return null; end if;
  return to_jsonb(g) - 'id' - 'consent';
end $$;

-- Public: saves changes to the person's own record. Email and reference code cannot change here.
create or replace function public.update_registration(p_email text, p_code text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare g public.graduates;
begin
  g := public._find_registration(p_email, p_code);
  if g.id is null then return false; end if;
  update public.graduates set
    full_name       = p_data->>'full_name',
    gender          = p_data->>'gender',
    birth_year      = nullif(p_data->>'birth_year', '')::int,
    phone           = p_data->>'phone',
    home_district   = p_data->>'home_district',
    studies         = p_data->'studies',
    turkish_level   = p_data->>'turkish_level',
    current_country = p_data->>'current_country',
    current_city    = p_data->>'current_city',
    current_status  = p_data->>'current_status',
    organization    = p_data->>'organization',
    job_title       = p_data->>'job_title',
    sector          = p_data->>'sector',
    linkedin        = p_data->>'linkedin',
    support_areas   = coalesce(array(select jsonb_array_elements_text(coalesce(p_data->'support_areas', '[]'::jsonb))), '{}'),
    story           = p_data->>'story',
    updated_at      = now()
  where id = g.id;
  return true;
end $$;

revoke all on function public._find_registration(text, text) from public, anon, authenticated;
revoke all on function public.get_registration(text, text) from public;
revoke all on function public.update_registration(text, text, jsonb) from public;
grant execute on function public.get_registration(text, text) to anon, authenticated;
grant execute on function public.update_registration(text, text, jsonb) to anon, authenticated;
