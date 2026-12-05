-- B2C: a parent can use Evolvea without a speech therapist.
--  * create_own_child   — a parent adds their own child (no invite needed)
--  * redeem_invite_for_child — later, a therapist's code links an EXISTING child
--  * delete_my_account  — the parent deletes the whole account (App Store 5.1.1(v), GDPR)
-- redeem_invite (code creates a new child) stays as it is.

create or replace function public.create_own_child(
  p_first_name text,
  p_birth_year int default null,
  p_avatar     text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name     text := btrim(coalesce(p_first_name, ''));
  v_child_id uuid;
begin
  if (select role from profiles where id = auth.uid()) is distinct from 'parent'::public.user_role then
    raise exception 'only_parent';
  end if;
  if char_length(v_name) not between 1 and 60 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if p_birth_year is not null and p_birth_year not between 2005 and 2030 then
    raise exception 'invalid_birth_year' using errcode = '22023';
  end if;
  if (select count(*) from children where parent_id = auth.uid()) >= 6 then
    raise exception 'too_many_children';
  end if;

  insert into children (parent_id, therapist_id, first_name, birth_year, avatar)
  values (
    auth.uid(), null, v_name, p_birth_year,
    case when p_avatar is not null and char_length(p_avatar) between 1 and 8 then p_avatar else '🦊' end
  )
  returning id into v_child_id;

  -- keeps the (currently paused) billing model consistent for every child
  insert into subscriptions (child_id) values (v_child_id) on conflict (child_id) do nothing;

  return v_child_id;
end;
$$;

create or replace function public.redeem_invite_for_child(p_code text, p_child_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite invites%rowtype;
  v_child  children%rowtype;
begin
  if (select role from profiles where id = auth.uid()) is distinct from 'parent'::public.user_role then
    raise exception 'only_parent';
  end if;

  select * into v_child from children where id = p_child_id and parent_id = auth.uid() for update;
  if not found then
    raise exception 'not_your_child';
  end if;
  if v_child.therapist_id is not null then
    raise exception 'already_linked';
  end if;

  select * into v_invite
  from invites
  where code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'))
    and redeemed_at is null
  for update;
  if not found then
    raise exception 'invalid_code';
  end if;

  update children set therapist_id = v_invite.therapist_id where id = v_child.id;

  update invites
  set redeemed_by = auth.uid(), redeemed_at = now(), child_id = v_child.id
  where id = v_invite.id;

  insert into subscriptions (child_id) values (v_child.id) on conflict (child_id) do nothing;

  insert into messages (child_id, sender_id, kind, body, meta)
  values (v_child.id, v_invite.therapist_id, 'system', '', jsonb_build_object('event', 'welcome'));

  return v_child.id;
end;
$$;

-- Deletes the caller's auth user; profiles, children, sessions, messages and
-- speech attempts follow through ON DELETE CASCADE (audio objects through the
-- existing storage trigger). Therapists are excluded on purpose: their
-- families must not lose their care history silently.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in';
  end if;
  if (select role from public.profiles where id = auth.uid()) is distinct from 'parent'::public.user_role then
    raise exception 'only_parent';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.create_own_child(text, int, text) from public, anon;
revoke execute on function public.redeem_invite_for_child(text, uuid) from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.create_own_child(text, int, text) to authenticated;
grant execute on function public.redeem_invite_for_child(text, uuid) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
