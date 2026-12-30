-- Keep less (30 Dec 2026): the nightly job now also removes
--   * reading dates older than 12 months (the app only shows recent weeks), and
--   * one-time codes 30 days after they were used or expired (only hashes are stored,
--     but there's no reason to keep them).
-- Reports and the action log are still kept: they are safeguarding records, and how
-- long to keep them is for the safeguarding lead to decide.

create or replace function public.run_retention() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.prayer_requests
     set status = 'archived', status_changed_at = now()
   where status in ('active', 'answered') and created_at < now() - interval '30 days';
  delete from public.posts where created_at < now() - interval '12 months';
  delete from public.prayer_requests where created_at < now() - interval '12 months';
  delete from public.join_attempts where at < now() - interval '7 days';
  -- Licensed Bible text not refreshed within 30 days (API.Bible Terms §11).
  delete from public.passages where fetched_at < now() - interval '30 days';
  delete from public.reading_days where day < public.today_sydney() - interval '12 months';
  delete from public.join_codes
   where coalesce(used_at, expires_at) < now() - interval '30 days'
     and (used_at is not null or expires_at < now());
end $$;
revoke execute on function public.run_retention() from public, anon, authenticated;
grant execute on function public.run_retention() to service_role;
