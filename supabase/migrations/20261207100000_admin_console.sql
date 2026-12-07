-- Admin console (/admin): read-only overview of the waiting list, accounts and activity.
-- Access is granted per user in public.admins (rows are added by hand with the service role / SQL editor).
-- Nobody reads the table directly; every admin_* function checks is_admin() first and raises 'forbidden' otherwise.

create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- no policies: anon/authenticated have no direct access
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

/** Key numbers for the console header plus waiting-list sign-ups per day (last 30 days, Bratislava time). */
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_today timestamptz := date_trunc('day', now() at time zone 'Europe/Bratislava') at time zone 'Europe/Bratislava';
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'waitlist_total',    (select count(*) from waitlist),
    'waitlist_today',    (select count(*) from waitlist where created_at >= v_today),
    'waitlist_7d',       (select count(*) from waitlist where created_at >= now() - interval '7 days'),
    'waitlist_referred', (select count(*) from waitlist where referred_by is not null),
    'parents',           (select count(*) from profiles where role = 'parent'),
    'therapists',        (select count(*) from profiles where role = 'therapist'),
    'children',          (select count(*) from children),
    'sessions_done',     (select count(*) from sessions where completed_at is not null),
    'sessions_7d',       (select count(*) from sessions where completed_at >= now() - interval '7 days'),
    'waitlist_by_day',   coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'n', d.n) order by d.day)
      from (
        select g.day::date as day,
               (select count(*) from waitlist w
                 where (w.created_at at time zone 'Europe/Bratislava')::date = g.day::date) as n
        from generate_series((v_today at time zone 'Europe/Bratislava')::date - 29,
                             (v_today at time zone 'Europe/Bratislava')::date, interval '1 day') as g(day)
      ) d
    ), '[]'::jsonb)
  );
end;
$$;

/** Waiting-list entries, newest first, with who referred them and how many they referred. */
create or replace function public.admin_waitlist(
  p_search text default null,
  p_limit  int  default 100,
  p_offset int  default 0
)
returns table (
  email          text,
  created_at     timestamptz,
  locale         text,
  code           text,
  referred_by    text,
  referrer_email text,
  referrals      int,
  source         jsonb,
  child_age      smallint,
  interests      text[],
  total          bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select w.email, w.created_at, w.locale, w.code, w.referred_by, r.email,
           (select count(*) from waitlist x where x.referred_by = w.code)::int,
           w.source, w.child_age, w.interests,
           count(*) over ()
    from waitlist w
    left join waitlist r on r.code = w.referred_by
    where p_search is null or btrim(p_search) = '' or w.email_norm like '%' || lower(btrim(p_search)) || '%'
    order by w.created_at desc
    limit least(greatest(coalesce(p_limit, 100), 1), 5000)
    offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

/** Accounts (parents and therapists) with sign-in time and activity. */
create or replace function public.admin_users(
  p_search text default null,
  p_limit  int  default 100,
  p_offset int  default 0
)
returns table (
  id              uuid,
  email           text,
  role            text,
  full_name       text,
  created_at      timestamptz,
  last_sign_in_at timestamptz,
  children        int,
  sessions_done   int,
  last_session_at timestamptz,
  is_admin        boolean,
  total           bigint
)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select p.id, u.email::text, p.role::text, p.full_name, p.created_at, u.last_sign_in_at,
           (select count(*) from public.children c where c.parent_id = p.id or c.therapist_id = p.id)::int,
           (select count(*) from public.sessions s join public.children c on c.id = s.child_id
             where (c.parent_id = p.id or c.therapist_id = p.id) and s.completed_at is not null)::int,
           (select max(s.completed_at) from public.sessions s join public.children c on c.id = s.child_id
             where c.parent_id = p.id or c.therapist_id = p.id),
           exists (select 1 from public.admins a where a.user_id = p.id),
           count(*) over ()
    from public.profiles p
    join auth.users u on u.id = p.id
    where p_search is null or btrim(p_search) = ''
       or lower(u.email) like '%' || lower(btrim(p_search)) || '%'
       or lower(p.full_name) like '%' || lower(btrim(p_search)) || '%'
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 100), 1), 5000)
    offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.admin_overview() from public, anon;
revoke execute on function public.admin_waitlist(text, int, int) from public, anon;
revoke execute on function public.admin_users(text, int, int) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_waitlist(text, int, int) to authenticated;
grant execute on function public.admin_users(text, int, int) to authenticated;
