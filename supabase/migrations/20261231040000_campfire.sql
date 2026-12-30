-- Campfire (31 Dec 2026): each fellowship group has a shared fire that grows as its
-- young people read this week, plus one Ignite-wide fire made from everyone's reading.
--
-- Product rules this keeps:
--   * No counts and no names of people leave the database: only a size (level 0..3).
--   * No ranking: rows come back in the groups' normal order (sort, name, id), never by size.
--   * Every active group with at least one joined young person gets a fire, however small.
--
-- The week runs Monday to Sunday in Sydney time and starts again each Monday.
--
-- How big the fire is:
--   ratio = reading days this week by the group's joined young people
--           / (joined young people × days so far this week, counting today)
--   level 0 "Embers"          ratio <  15%  (also when nobody has read yet: never "out")
--   level 1 "Small fire"      15% ≤ ratio < 35%
--   level 2 "Burning steady"  35% ≤ ratio < 60%
--   level 3 "Blazing"         ratio ≥ 60%
--
-- "Joined" means role = 'youth' with a sign-in (auth_user_id is not null): people a
-- leader has added who haven't joined yet don't make their group's fire look smaller.
-- The Ignite row (group_id null, name 'Ignite') uses the same sum over every active group.
--
-- is_mine marks the caller's own group (always false for leaders and for the Ignite row).

create function public.campfire_week()
returns table (group_id uuid, group_name text, sort smallint, level smallint, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  with week as (
    select t.today,
           t.today - (extract(isodow from t.today)::int - 1) as monday,
           extract(isodow from t.today)::int as days_so_far
    from (select public.today_sydney() as today) t
  ),
  youth as (
    select m.id, m.group_id
    from public.members m
    join public.groups g on g.id = m.group_id and g.archived_at is null
    where m.role = 'youth' and m.auth_user_id is not null
  ),
  per_group as (
    select y.group_id,
           count(distinct y.id) as people,
           count(rd.day) as reads
    from youth y
    cross join week w
    left join public.reading_days rd
      on rd.member_id = y.id and rd.day between w.monday and w.today
    group by y.group_id
  ),
  fires as (
    select pg.group_id, g.name as group_name, g.sort, pg.people, pg.reads, 1 as part
    from per_group pg join public.groups g on g.id = pg.group_id
    union all
    select null, 'Ignite', 0::smallint, sum(pg.people), sum(pg.reads), 0
    from per_group pg
  )
  select f.group_id,
         f.group_name,
         f.sort,
         (case
            when f.people is null or f.people = 0 then 0
            when f.reads::numeric / (f.people * w.days_so_far) >= 0.60 then 3
            when f.reads::numeric / (f.people * w.days_so_far) >= 0.35 then 2
            when f.reads::numeric / (f.people * w.days_so_far) >= 0.15 then 1
            else 0
          end)::smallint as level,
         coalesce(f.group_id = private.my_group_id(), false) as is_mine
  from fires f cross join week w
  order by f.part, f.sort, f.group_name, f.group_id
$$;

revoke execute on function public.campfire_week() from public, anon;
grant execute on function public.campfire_week() to authenticated;
