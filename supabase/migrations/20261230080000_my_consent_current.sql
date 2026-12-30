-- So the app can say "posting is paused" before a young person writes something,
-- instead of after they press Share (30 Dec 2026).
-- Answers only about the caller, like the other public stand-ins: nobody can ask
-- about another member's consent.
create function public.my_consent_current() returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce(private.consent_current(private.my_member_id()), false)
$$;
revoke execute on function public.my_consent_current() from public, anon;
grant execute on function public.my_consent_current() to authenticated;
