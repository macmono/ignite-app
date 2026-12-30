-- Reading: a question for today from leaders, and catching up within this week (31 Dec 2026).
--
-- 1. Leaders can add an optional short question to a day's reading. It shows first in the
--    "Try a question" panel on the reading screen. Nothing a young person writes is stored.
-- 2. A young person can mark a reading they missed earlier this week (Monday to today, Sydney
--    time). Yesterday still counts even when it was last week, so a late-night Sunday reading
--    finished after midnight isn't lost. Still only dates are stored.

alter table public.reading_plan
  add column question text check (question is null or char_length(question) <= 140);

-- Same name and member check as before; only the window of days changes.
-- (private.my_member_id() is the same helper the old rule pointed at.)
drop policy days_insert on public.reading_days;
create policy days_insert on public.reading_days for insert to authenticated
  with check (
    member_id = private.my_member_id()
    and day <= public.today_sydney()
    and (
      -- Monday of the current Sydney week (date_trunc on a plain timestamp: no time zone involved).
      day >= date_trunc('week', public.today_sydney()::timestamp)::date
      or day = public.today_sydney() - 1
    )
  );
