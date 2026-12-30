-- Share by day (1 January 2027, user testing).
--
-- Reflections are now shared only at the end of a SOAP reading, and the Share tab
-- shows one day at a time: the day's reading, then the group's reflections on it,
-- then replies. Each post remembers which reading day it reflects on, so a catch-up
-- on Monday's reading written on Wednesday shows under Monday.
--
-- Existing posts get the Sydney date they were written.

alter table public.posts add column day date;
update public.posts set day = (created_at at time zone 'Australia/Sydney')::date where day is null;
alter table public.posts alter column day set default public.today_sydney();
alter table public.posts alter column day set not null;

create index posts_group_day on public.posts (group_id, day);
