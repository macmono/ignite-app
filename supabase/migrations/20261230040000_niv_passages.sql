-- NIV through API.Bible (Starter plan, non-commercial), alongside the Berean Standard Bible.
--
-- API.Bible's terms allow storing its text if it is refreshed at least every 30 days
-- (Terms §11; care.api.bible/article/401-caching-content). Each stored passage keeps the
-- FUMS token API.Bible returned with it, which the reading screen reports when it shows
-- the text (required for web apps, Terms §3.3). The Berean text (public domain) stays
-- stored permanently as the fallback.

alter table public.passages add column fums_token text;
alter table public.passages drop constraint passages_pkey;
alter table public.passages add primary key (ref, translation);

-- Nightly: also drop licensed text that hasn't been refreshed within 30 days.
create or replace function public.run_retention() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.prayer_requests
     set status = 'archived', status_changed_at = now()
   where status in ('active', 'answered') and created_at < now() - interval '30 days';
  delete from public.posts where created_at < now() - interval '12 months';
  delete from public.prayer_requests where created_at < now() - interval '12 months';
  delete from public.join_attempts where at < now() - interval '7 days';
  delete from public.passages where translation <> 'BSB' and fetched_at < now() - interval '30 days';
end $$;
revoke execute on function public.run_retention() from public, anon, authenticated;
grant execute on function public.run_retention() to service_role;
