-- Leaders manage fellowship groups in the app (no more SQL by hand).
--
-- 1. A group can be retired (archived_at) instead of deleted, so old posts and
--    prayer requests keep their group and the history stays readable. Retired
--    groups are hidden from pickers and can't take new members.
-- 2. Names must be unique among active groups only, so "Jay’s Boys" can be used
--    again next year after last year's group is retired.
-- 3. Leader-only functions to create, rename, reorder, set leaders, move a young
--    person, retire and restore. Each one checks is_leader() first and writes
--    the action log.
-- 4. add_member refuses a retired group, and no member can be put into one.
-- 5. Groups can no longer be deleted through the web API: deleting one would
--    also delete its posts and prayer requests. Retire it instead.

alter table public.groups add column archived_at timestamptz;

alter table public.groups drop constraint groups_name_key;
create unique index groups_active_name_key on public.groups (lower(name)) where archived_at is null;

revoke delete on public.groups from authenticated;

-- ---------------------------------------------------------------------------
-- Nobody joins or is moved into a retired group (covers direct table writes too).
-- FOR SHARE waits for a retire in progress, so a member can't slip in meanwhile.
-- ---------------------------------------------------------------------------
create function private.member_group_active() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.group_id is not null then
    perform 1 from public.groups g where g.id = new.group_id and g.archived_at is null for share;
    if not found then
      raise exception 'That group isn''t available' using errcode = '22023';
    end if;
  end if;
  return new;
end $$;
revoke execute on function private.member_group_active() from public, anon, authenticated;

create trigger members_group_active
  before insert or update of group_id on public.members
  for each row execute function private.member_group_active();

-- Tidy a group name: trimmed, 1 to 40 characters.
create function private.clean_group_name(p_name text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
begin
  if char_length(v_name) not between 1 and 40 then
    raise exception 'Group names are 1 to 40 characters' using errcode = '22023';
  end if;
  return v_name;
end $$;
-- Only the functions below (running as the owner) call it.
revoke execute on function private.clean_group_name(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Create
-- ---------------------------------------------------------------------------
create function public.create_group(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_id uuid;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  v_name := private.clean_group_name(p_name);
  if exists (select 1 from public.groups g where g.archived_at is null and lower(g.name) = lower(v_name)) then
    raise exception 'There is already a group with that name' using errcode = '23505';
  end if;
  insert into public.groups (name, sort)
  values (v_name, (select coalesce(max(g.sort), 0) + 1 from public.groups g where g.archived_at is null))
  returning id into v_id;
  perform public.log_action('group_created', v_name);
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- Rename (active groups only)
-- ---------------------------------------------------------------------------
create function public.rename_group(p_id uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_old text;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  v_name := private.clean_group_name(p_name);
  select g.name into v_old from public.groups g where g.id = p_id and g.archived_at is null for update;
  if not found then
    raise exception 'That group isn''t available' using errcode = 'P0002';
  end if;
  if v_old = v_name then
    return;
  end if;
  if exists (select 1 from public.groups g
             where g.archived_at is null and g.id <> p_id and lower(g.name) = lower(v_name)) then
    raise exception 'There is already a group with that name' using errcode = '23505';
  end if;
  update public.groups set name = v_name where id = p_id;
  perform public.log_action('group_renamed', v_old || ' → ' || v_name);
end $$;

-- ---------------------------------------------------------------------------
-- Move a group up (-1) or down (+1) in the list. Not logged: it changes only the order.
-- ---------------------------------------------------------------------------
create function public.move_group(p_id uuid, p_direction int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_pos int;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  if p_direction is null or p_direction not in (-1, 1) then
    raise exception 'Direction must be -1 or 1' using errcode = '22023';
  end if;
  -- Number the active groups 1, 2, 3… in their current order (older groups may all be 0).
  perform 1 from public.groups g where g.archived_at is null for update;
  with ordered as (
    select g.id, row_number() over (order by g.sort, g.name, g.id) as rn
    from public.groups g where g.archived_at is null
  )
  update public.groups g set sort = o.rn from ordered o where g.id = o.id and g.sort <> o.rn;

  select g.sort into v_pos from public.groups g where g.id = p_id and g.archived_at is null;
  if not found then
    raise exception 'That group isn''t available' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.groups g where g.archived_at is null and g.sort = v_pos + p_direction) then
    return; -- already at the top or bottom
  end if;
  update public.groups g
     set sort = case when g.id = p_id then v_pos + p_direction else v_pos end
   where g.archived_at is null and (g.id = p_id or g.sort = v_pos + p_direction);
end $$;

-- ---------------------------------------------------------------------------
-- Set who leads a group (replaces the list). Every id must be a leader.
-- ---------------------------------------------------------------------------
create function public.set_group_leaders(p_group uuid, p_leaders uuid[]) returns void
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
             where not exists (select 1 from public.members m where m.id = l.id and m.role = 'leader')) then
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
-- Move a young person to another active group.
-- ---------------------------------------------------------------------------
create function public.move_member(p_member uuid, p_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_from uuid;
  v_from_name text;
  v_to text;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  select g.name into v_to from public.groups g where g.id = p_group and g.archived_at is null;
  if not found then
    raise exception 'That group isn''t available' using errcode = 'P0002';
  end if;
  select m.display_name, m.group_id into v_name, v_from
  from public.members m where m.id = p_member and m.role = 'youth' for update;
  if not found then
    raise exception 'Only young people can be moved between groups' using errcode = '22023';
  end if;
  if v_from = p_group then
    return;
  end if;
  select g.name into v_from_name from public.groups g where g.id = v_from;
  update public.members set group_id = p_group where id = p_member;
  perform public.log_action('member_moved',
    left(v_name || coalesce(' from ' || v_from_name, '') || ' to ' || v_to, 200));
end $$;

-- ---------------------------------------------------------------------------
-- Retire a group (only when nobody is in it). Kept for history, hidden from pickers.
-- ---------------------------------------------------------------------------
create function public.retire_group(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  select g.name into v_name from public.groups g where g.id = p_id and g.archived_at is null for update;
  if not found then
    raise exception 'That group isn''t available' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.members m where m.group_id = p_id) then
    raise exception 'Move everyone out of this group before retiring it' using errcode = '55006';
  end if;
  update public.groups set archived_at = now() where id = p_id;
  perform public.log_action('group_retired', v_name);
end $$;

-- ---------------------------------------------------------------------------
-- Bring a retired group back (at the end of the list), if its name is free.
-- ---------------------------------------------------------------------------
create function public.restore_group(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  select g.name into v_name from public.groups g where g.id = p_id and g.archived_at is not null for update;
  if not found then
    raise exception 'That group isn''t retired' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.groups g where g.archived_at is null and lower(g.name) = lower(v_name)) then
    raise exception 'There is already a group with that name' using errcode = '23505';
  end if;
  update public.groups
     set archived_at = null,
         sort = (select coalesce(max(g.sort), 0) + 1 from public.groups g where g.archived_at is null)
   where id = p_id;
  perform public.log_action('group_restored', v_name);
end $$;

revoke execute on function
  public.create_group(text), public.rename_group(uuid, text), public.move_group(uuid, int),
  public.set_group_leaders(uuid, uuid[]), public.move_member(uuid, uuid),
  public.retire_group(uuid), public.restore_group(uuid)
  from public, anon;
grant execute on function
  public.create_group(text), public.rename_group(uuid, text), public.move_group(uuid, int),
  public.set_group_leaders(uuid, uuid[]), public.move_member(uuid, uuid),
  public.retire_group(uuid), public.restore_group(uuid)
  to authenticated;

-- ---------------------------------------------------------------------------
-- add_member: unchanged except that it refuses a retired group.
-- ---------------------------------------------------------------------------
create or replace function public.add_member(
  p_first_name text, p_last_initial text, p_group uuid, p_age public.age_band, p_consent_on date)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  if p_consent_on is null or p_consent_on > public.today_sydney() or p_consent_on < public.today_sydney() - interval '1 year' then
    raise exception 'Consent date must be within the last 12 months' using errcode = '22023';
  end if;
  if not exists (select 1 from public.groups g where g.id = p_group and g.archived_at is null) then
    raise exception 'That group isn''t available' using errcode = '22023';
  end if;
  insert into public.members (role, first_name, last_initial, group_id, age_band, created_by)
  values ('youth', p_first_name, upper(p_last_initial), p_group, p_age, public.my_member_id())
  returning id into v_id;
  insert into public.consents (member_id, received_on, recorded_by)
  values (v_id, p_consent_on, public.my_member_id());
  perform public.log_action('member_added', p_first_name || ' ' || upper(p_last_initial) || '.');
  return v_id;
end $$;
