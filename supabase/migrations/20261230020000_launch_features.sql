-- Launch features: stored Bible passages, group leaders, prayer review.

-- Bible passages for the reading plan. The Berean Standard Bible is public domain,
-- so its text may be stored. (NIV text must never be stored: see the roadmap.)
create table public.passages (
  ref text primary key check (char_length(ref) between 3 and 60),
  translation text not null default 'BSB',
  verses jsonb not null check (jsonb_typeof(verses) = 'array'),  -- [{"n": 6, "text": "..."}]
  fetched_at timestamptz not null default now()
);
alter table public.passages enable row level security;
create policy passages_read on public.passages for select to authenticated using (true);
create policy passages_write on public.passages for all to authenticated
  using (public.is_leader()) with check (public.is_leader());
grant select, insert, update, delete on public.passages to authenticated;
grant all on public.passages to service_role;

-- Which leaders lead which group. Shown to youth ("Leaders: Josh and Priya").
-- Every leader can still see every group; this is for display and defaults.
create table public.group_leaders (
  group_id uuid not null references public.groups (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  primary key (group_id, member_id)
);
alter table public.group_leaders enable row level security;
create policy group_leaders_read on public.group_leaders for select to authenticated using (true);
create policy group_leaders_write on public.group_leaders for all to authenticated
  using (public.is_leader()) with check (public.is_leader());
grant select, insert, delete on public.group_leaders to authenticated;
grant all on public.group_leaders to service_role;

-- A leader approves a request for all of Ignite, or keeps it to the person's group.
create function public.review_prayer(p_id uuid, p_to_all boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  update public.prayer_requests r
     set audience = case when p_to_all then 'all'::public.prayer_audience else 'group'::public.prayer_audience end,
         status = 'active', status_changed_at = now()
   where r.id = p_id and r.status = 'waiting'
  returning (select m.display_name from public.members m where m.id = r.author_id) into v_name;
  if not found then
    raise exception 'That request is no longer waiting' using errcode = 'P0002';
  end if;
  perform public.log_action(
    case when p_to_all then 'prayer_approved' else 'prayer_kept_to_group' end,
    coalesce(v_name, 'a member'));
end $$;
revoke execute on function public.review_prayer(uuid, boolean) from public, anon;
grant execute on function public.review_prayer(uuid, boolean) to authenticated;

-- A leader records changes to the week's plan in the action log.
create function public.log_plan_change(p_detail text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  perform public.log_action('plan_changed', left(p_detail, 200));
end $$;
revoke execute on function public.log_plan_change(text) from public, anon;
grant execute on function public.log_plan_change(text) to authenticated;
