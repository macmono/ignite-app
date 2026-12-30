-- Fixes from Supabase's security advisor (30 Dec 2026).
--
-- 1. The helper functions the access rules use (is_leader, my_member_id,
--    my_group_id, consent_current) move to a `private` schema the web API
--    doesn't expose. The access rules keep working: they point at the
--    functions themselves, not their names.
-- 2. Functions that call the helpers by name keep working through small
--    public stand-ins that run with the caller's own rights and only ever
--    answer about the caller. consent_current gets no stand-in, so nobody
--    can ask about another member's consent.
-- 3. The `people` view no longer runs with the owner's rights; it reads
--    from a private function that applies the same filter.

create schema if not exists private;
revoke all on schema private from public, anon;
-- Signed-in users need to reach the helpers because the access rules call them.
-- The schema isn't exposed through the API, so they can't be called from outside.
grant usage on schema private to authenticated, service_role;

alter function public.is_leader() set schema private;
alter function public.my_member_id() set schema private;
alter function public.my_group_id() set schema private;
alter function public.consent_current(uuid) set schema private;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  private.is_leader(), private.my_member_id(), private.my_group_id(), private.consent_current(uuid)
  to authenticated;

-- Public stand-ins (security invoker: run with the caller's rights).
create function public.is_leader() returns boolean
language sql stable security invoker set search_path = '' as $$
  select private.is_leader()
$$;

create function public.my_member_id() returns uuid
language sql stable security invoker set search_path = '' as $$
  select private.my_member_id()
$$;

create function public.my_group_id() returns uuid
language sql stable security invoker set search_path = '' as $$
  select private.my_group_id()
$$;

revoke execute on function public.is_leader(), public.my_member_id(), public.my_group_id() from public, anon;
grant execute on function public.is_leader(), public.my_member_id(), public.my_group_id() to authenticated;

-- Names others may see, filtered by a private function instead of an owner-rights view.
create function private.visible_people()
returns table (id uuid, display_name text, role public.member_role, group_id uuid)
language sql stable security definer set search_path = '' as $$
  select m.id, m.display_name, m.role, m.group_id
  from public.members m
  where m.role = 'leader'
     or m.group_id = private.my_group_id()
     or private.is_leader()
$$;
revoke execute on function private.visible_people() from public, anon;
grant execute on function private.visible_people() to authenticated;

drop view public.people;
create view public.people with (security_invoker = true) as
  select id, display_name, role, group_id from private.visible_people();
revoke all on public.people from anon, authenticated;
grant select on public.people to authenticated;
