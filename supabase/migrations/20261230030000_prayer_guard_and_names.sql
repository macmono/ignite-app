-- Fixes raised while building Prayer (30 Dec 2026).

-- 1. A request for all of Ignite that a leader hasn't approved can only stay waiting
--    or be archived. Putting an archived all-of-Ignite request back on the wall sends
--    it to a leader to check again, so nothing reaches everyone without a leader.
create or replace function public.prayer_status_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.status := case when new.audience = 'all' then 'waiting' else 'active' end;
  elsif new.status is distinct from old.status then
    if not public.is_leader() then
      if new.status = 'waiting' or (old.status = 'waiting' and new.status <> 'archived') then
        raise exception 'Only a leader can approve a request for all of Ignite' using errcode = '42501';
      end if;
      if old.status = 'archived' and new.status in ('active', 'answered') and new.audience = 'all' then
        new.status := 'waiting';
      end if;
    end if;
    new.status_changed_at := now();
  end if;
  return new;
end $$;

-- 2. Names on approved all-of-Ignite requests: everyone may see the author's name and the
--    names of people praying for it (they chose to share with the whole youth group).
create or replace function private.visible_people()
returns table (id uuid, display_name text, role public.member_role, group_id uuid)
language sql stable security definer set search_path = '' as $$
  select m.id, m.display_name, m.role, m.group_id
  from public.members m
  where m.role = 'leader'
     or m.group_id = private.my_group_id()
     or private.is_leader()
     or exists (
       select 1 from public.prayer_requests r
       where r.author_id = m.id and r.audience = 'all'
         and r.status in ('active', 'answered') and r.hidden_at is null)
     or exists (
       select 1 from public.prayer_praying pp
       join public.prayer_requests r on r.id = pp.prayer_id
       where pp.member_id = m.id and r.audience = 'all'
         and r.status in ('active', 'answered') and r.hidden_at is null)
$$;

-- 3. Passcode reset codes work only for youth accounts (leaders reset through Supabase).
create or replace function public.redeem_reset_code(p_code_hash text, p_username text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_code public.join_codes%rowtype;
  v_auth uuid;
begin
  select * into v_code from public.join_codes
   where code_hash = p_code_hash and purpose = 'reset' for update;
  if not found or v_code.used_at is not null or v_code.expires_at < now() then
    raise exception 'Code not valid' using errcode = '22023';
  end if;
  select auth_user_id into v_auth from public.members
   where id = v_code.member_id and username = p_username and role = 'youth';
  if v_auth is null then
    raise exception 'Code not valid' using errcode = '22023';
  end if;
  update public.join_codes set used_at = now() where id = v_code.id;
  insert into public.audit_log (actor_id, actor_name, action, detail)
  select id, display_name, 'passcode_reset', 'with a reset code' from public.members where id = v_code.member_id;
  return v_auth;
end $$;
revoke execute on function public.redeem_reset_code(text, text) from public, anon, authenticated;
grant execute on function public.redeem_reset_code(text, text) to service_role;
