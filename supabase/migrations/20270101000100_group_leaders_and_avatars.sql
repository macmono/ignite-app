-- Group leaders and animal avatars (1 January 2027).
--
-- GROUP LEADERS
-- The existing 'leader' role stays as it is: the full leader console (People, Plan,
-- Reports, Groups, approvals). These are the admins (the owner and Linda C.).
-- A 'group_leader' uses the youth app like a young person in their own fellowship
-- group (read, share, reply, pray), and also:
--   * sees every "Leaders only" prayer request, from any group, and can reply to it;
--   * can reply to prayer requests in their own group;
--   * signs in with email, passcode AND an authenticator code (aal2), like leaders.
--     Without aal2 they get none of the extra access.
-- They don't need a consent form (they're adults), their posts show as from a leader,
-- and their reading doesn't count toward the Campfire (it already counts youth only).
-- They can't see reports, People, the plan editor or the action log, and can't
-- approve requests for all of Ignite.
--
-- AVATARS
-- A young person can pick one of a fixed set of animal drawings. There are no photo
-- uploads: the value is a short name from the list below, checked by the database.

-- ---------------------------------------------------------------------------
-- Members: group leaders need a group but no age band; avatar column.
-- ---------------------------------------------------------------------------
alter table public.members drop constraint youth_need_group;
alter table public.members add constraint youth_need_group check (
  role = 'leader'
  or (role = 'group_leader' and group_id is not null)
  or (group_id is not null and age_band is not null)
);

alter table public.members add column avatar text check (avatar in (
  'fox', 'owl', 'bear', 'bunny', 'cat', 'dog', 'panda', 'koala', 'penguin', 'turtle'
));

-- ---------------------------------------------------------------------------
-- Helpers.
-- ---------------------------------------------------------------------------
create function private.is_group_leader() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.members m where m.auth_user_id = auth.uid() and m.role = 'group_leader')
$$;
revoke execute on function private.is_group_leader() from public, anon;
grant execute on function private.is_group_leader() to authenticated;

-- Public stand-in, answers only about the caller.
create function public.is_group_leader() returns boolean
language sql stable security invoker set search_path = '' as $$
  select private.is_group_leader()
$$;
revoke execute on function public.is_group_leader() from public, anon;
grant execute on function public.is_group_leader() to authenticated;

-- Adults don't need a consent form: leaders and group leaders can always post.
create or replace function private.consent_current(p_member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.consents c
    where c.member_id = p_member
      and c.received_on > public.today_sydney() - interval '1 year'
  ) or exists (select 1 from public.members m where m.id = p_member and m.role in ('leader', 'group_leader'))
$$;

-- ---------------------------------------------------------------------------
-- Prayer: group leaders see "Leaders only" requests and can reply.
-- ---------------------------------------------------------------------------
drop policy prayers_read on public.prayer_requests;
create policy prayers_read on public.prayer_requests for select to authenticated
  using (
    author_id = private.my_member_id()
    or private.is_leader()
    or (
      hidden_at is null
      and status in ('active', 'answered')
      and (
        audience = 'all'
        or (audience = 'group' and group_id = private.my_group_id())
        or (audience = 'leaders' and private.is_group_leader())
      )
    )
  );

-- Which requests a group leader may reply to: Leaders only (any group), and their own group's.
create function private.group_leader_can_reply(p_prayer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_group_leader() and exists (
    select 1 from public.prayer_requests r
    where r.id = p_prayer
      and r.hidden_at is null
      and r.status in ('active', 'answered')
      and (r.audience = 'leaders' or (r.audience = 'group' and r.group_id = private.my_group_id()))
  )
$$;
revoke execute on function private.group_leader_can_reply(uuid) from public, anon;
grant execute on function private.group_leader_can_reply(uuid) to authenticated;

drop policy prayer_replies_insert on public.prayer_replies;
create policy prayer_replies_insert on public.prayer_replies for insert to authenticated
  with check (
    author_id = private.my_member_id()
    and (private.is_leader() or private.group_leader_can_reply(prayer_id))
  );

-- Edits and deletes of their own replies are logged by the existing trigger, whoever wrote them.
drop policy prayer_replies_update_own on public.prayer_replies;
create policy prayer_replies_update_own on public.prayer_replies for update to authenticated
  using ((private.is_leader() or private.is_group_leader()) and author_id = private.my_member_id())
  with check ((private.is_leader() or private.is_group_leader()) and author_id = private.my_member_id());
drop policy prayer_replies_delete_own on public.prayer_replies;
create policy prayer_replies_delete_own on public.prayer_replies for delete to authenticated
  using ((private.is_leader() or private.is_group_leader()) and author_id = private.my_member_id());

-- ---------------------------------------------------------------------------
-- Names (and avatars) others may see. Group leaders are visible to everyone, like
-- leaders; a group leader also sees who wrote a "Leaders only" request.
-- ---------------------------------------------------------------------------
drop view public.people;
drop function private.visible_people();
create function private.visible_people()
returns table (id uuid, display_name text, role public.member_role, group_id uuid, avatar text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.display_name, m.role, m.group_id, m.avatar
  from public.members m
  where m.role in ('leader', 'group_leader')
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
     or (private.is_group_leader() and exists (
       select 1 from public.prayer_requests r
       where r.author_id = m.id and r.audience = 'leaders'
         and r.status in ('active', 'answered') and r.hidden_at is null))
$$;
revoke execute on function private.visible_people() from public, anon;
grant execute on function private.visible_people() to authenticated;

create view public.people with (security_invoker = true) as
  select id, display_name, role, group_id, avatar from private.visible_people();
revoke all on public.people from anon, authenticated;
grant select on public.people to authenticated;

-- ---------------------------------------------------------------------------
-- Group leaders can be named as a group's leaders (shown to youth as "Leaders: …").
-- Same as before, except the role check.
-- ---------------------------------------------------------------------------
create or replace function public.set_group_leaders(p_group uuid, p_leaders uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_leaders uuid[] := coalesce(p_leaders, '{}');
  v_group text;
  v_names text;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  select g.name into v_group from public.groups g where g.id = p_group and g.archived_at is null for update;
  if not found then
    raise exception 'That group isn''t available' using errcode = 'P0002';
  end if;
  if exists (select 1 from unnest(v_leaders) l(id)
             where not exists (select 1 from public.members m where m.id = l.id and m.role in ('leader', 'group_leader'))) then
    raise exception 'Only leaders can lead a group' using errcode = '22023';
  end if;
  delete from public.group_leaders gl where gl.group_id = p_group and not (gl.member_id = any (v_leaders));
  insert into public.group_leaders (group_id, member_id)
  select distinct p_group, l.id from unnest(v_leaders) l(id)
  on conflict do nothing;

  select string_agg(m.display_name, ', ' order by m.display_name) into v_names
  from public.group_leaders gl join public.members m on m.id = gl.member_id
  where gl.group_id = p_group;
  perform public.log_action('group_leaders_set', left(v_group || ': ' || coalesce(v_names, 'no leaders'), 200));
end $$;

-- ---------------------------------------------------------------------------
-- Avatars: each person sets only their own, from the fixed list (checked above).
-- ---------------------------------------------------------------------------
create function public.set_my_avatar(p_avatar text) returns void
language sql security definer set search_path = '' as $$
  update public.members set avatar = p_avatar where id = private.my_member_id()
$$;
revoke execute on function public.set_my_avatar(text) from public, anon;
grant execute on function public.set_my_avatar(text) to authenticated;
