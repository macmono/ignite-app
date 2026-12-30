-- NIV only (30 Dec 2026): the Berean Standard Bible is no longer used, so its stored text goes.
delete from public.passages where translation = 'BSB';
alter table public.passages alter column translation set default 'NIV';

-- Licensed text not refreshed within 30 days is removed nightly (API.Bible Terms §11).
create or replace function public.run_retention() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.prayer_requests
     set status = 'archived', status_changed_at = now()
   where status in ('active', 'answered') and created_at < now() - interval '30 days';
  delete from public.posts where created_at < now() - interval '12 months';
  delete from public.prayer_requests where created_at < now() - interval '12 months';
  delete from public.join_attempts where at < now() - interval '7 days';
  delete from public.passages where fetched_at < now() - interval '30 days';
end $$;
revoke execute on function public.run_retention() from public, anon, authenticated;
grant execute on function public.run_retention() to service_role;
