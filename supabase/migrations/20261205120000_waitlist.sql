-- B2C waiting list for parents (homepage "/").
-- Nobody reads or writes the table directly: the public form goes through
-- join_waitlist() (SECURITY DEFINER) and the homepage counter through
-- waitlist_count(). Only the service role / dashboard can list entries.

create table public.waitlist (
  id           uuid primary key default gen_random_uuid(),
  email        text not null,
  email_norm   text generated always as (lower(btrim(email))) stored,
  child_age    smallint check (child_age between 3 and 15),
  interests    text[] not null default '{}',
  locale       text not null default 'sk' check (locale in ('sk', 'en', 'de')),
  code         text not null unique,
  referred_by  text,
  source       jsonb not null default '{}',
  consent_at   timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  constraint waitlist_email_shape check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  constraint waitlist_interests_size check (cardinality(interests) <= 8)
);

create unique index waitlist_email_norm_key on public.waitlist (email_norm);
create index waitlist_referred_by_idx on public.waitlist (referred_by);

alter table public.waitlist enable row level security;
-- no policies: anon/authenticated have no direct access
revoke all on public.waitlist from anon, authenticated;

-- 8-character share code without look-alike characters
create or replace function public.waitlist_new_code()
returns text
language sql
volatile
set search_path = public
as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '')
  from generate_series(1, 8);
$$;

/**
 * Join the waiting list. Idempotent per e-mail: a second sign-up returns the
 * existing share code with status 'already' and does not change the entry.
 * Returns { status: 'joined' | 'already', code: text }.
 */
create or replace function public.join_waitlist(
  p_email      text,
  p_child_age  smallint default null,
  p_interests  text[] default '{}',
  p_locale     text default 'sk',
  p_ref        text default null,
  p_source     jsonb default '{}'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := btrim(coalesce(p_email, ''));
  v_code  text;
  v_ref   text;
begin
  if v_email = '' or length(v_email) > 254 or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_email' using errcode = '22023';
  end if;

  select code into v_code from public.waitlist where email_norm = lower(v_email);
  if v_code is not null then
    return jsonb_build_object('status', 'already', 'code', v_code);
  end if;

  -- the function is callable by anon over REST: a global brake against floods
  if (select count(*) from public.waitlist where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'rate_limited' using errcode = '54000';
  end if;

  -- only keep a referral code that really exists
  select code into v_ref from public.waitlist where code = lower(btrim(coalesce(p_ref, '')));

  loop
    v_code := public.waitlist_new_code();
    exit when not exists (select 1 from public.waitlist where code = v_code);
  end loop;

  insert into public.waitlist (email, child_age, interests, locale, code, referred_by, source)
  values (
    v_email,
    case when p_child_age between 3 and 15 then p_child_age end,
    coalesce((
      select array_agg(i) from (
        select distinct i from unnest(coalesce(p_interests, '{}')) as u(i) where i ~ '^[a-z_]{1,24}$' limit 8
      ) s
    ), '{}'),
    case when p_locale in ('sk', 'en', 'de') then p_locale else 'sk' end,
    v_code,
    v_ref,
    coalesce(p_source, '{}')
  )
  on conflict (email_norm) do nothing;

  if not found then
    -- a concurrent insert of the same e-mail won the race
    select code into v_code from public.waitlist where email_norm = lower(v_email);
    return jsonb_build_object('status', 'already', 'code', v_code);
  end if;

  return jsonb_build_object('status', 'joined', 'code', v_code);
end;
$$;

-- How many families are waiting (the homepage shows it only above a threshold).
create or replace function public.waitlist_count()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer from public.waitlist;
$$;

revoke execute on function public.waitlist_new_code() from public, anon, authenticated;
revoke execute on function public.join_waitlist(text, smallint, text[], text, text, jsonb) from public;
revoke execute on function public.waitlist_count() from public;
grant execute on function public.join_waitlist(text, smallint, text[], text, text, jsonb) to anon, authenticated;
grant execute on function public.waitlist_count() to anon, authenticated;
