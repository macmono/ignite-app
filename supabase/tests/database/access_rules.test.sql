-- Access-rule tests: each role sees only what it should.
-- Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

-- Fixtures (inserted as the database owner, so RLS doesn't apply here)
insert into auth.users (id, email) values
  ('a1111111-1111-1111-1111-111111111111', 'youth-a@test.invalid'),
  ('a2222222-2222-2222-2222-222222222222', 'youth-b@test.invalid'),
  ('a3333333-3333-3333-3333-333333333333', 'youth-c@test.invalid'),
  ('a4444444-4444-4444-4444-444444444444', 'youth-d@test.invalid'),
  ('a8888888-8888-8888-8888-888888888888', 'leader-2@test.invalid'),
  ('a9999999-9999-9999-9999-999999999999', 'leader@test.invalid');

insert into public.groups (id, name) values
  ('b1000000-0000-0000-0000-000000000010', 'Year 10'),
  ('b1000000-0000-0000-0000-000000000009', 'Year 9');

insert into public.members (id, auth_user_id, role, first_name, last_initial, group_id, age_band) values
  ('c1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'youth', 'Sam', 'K', 'b1000000-0000-0000-0000-000000000010', '15-18'),
  ('c2222222-2222-2222-2222-222222222222', 'a2222222-2222-2222-2222-222222222222', 'youth', 'Grace', 'L', 'b1000000-0000-0000-0000-000000000009', '12-14'),
  ('c3333333-3333-3333-3333-333333333333', 'a3333333-3333-3333-3333-333333333333', 'youth', 'Aiden', 'Q', 'b1000000-0000-0000-0000-000000000010', '15-18'),
  ('c4444444-4444-4444-4444-444444444444', 'a4444444-4444-4444-4444-444444444444', 'youth', 'Mia', 'T', 'b1000000-0000-0000-0000-000000000010', '15-18'),
  ('c8888888-8888-8888-8888-888888888888', 'a8888888-8888-8888-8888-888888888888', 'leader', 'Priya', 'S', null, null),
  ('c9999999-9999-9999-9999-999999999999', 'a9999999-9999-9999-9999-999999999999', 'leader', 'Josh', 'P', null, null);

insert into public.consents (member_id, received_on) values
  ('c1111111-1111-1111-1111-111111111111', public.today_sydney() - 30),
  ('c2222222-2222-2222-2222-222222222222', public.today_sydney() - 30),
  ('c3333333-3333-3333-3333-333333333333', public.today_sydney() - 400),  -- lapsed
  ('c4444444-4444-4444-4444-444444444444', public.today_sydney() - 30);

insert into public.posts (id, group_id, author_id, body) values
  ('d1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000010', 'c4444444-4444-4444-4444-444444444444', 'Year 10 post by Mia'),
  ('d1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000009', 'c2222222-2222-2222-2222-222222222222', 'Year 9 post by Grace'),
  ('d1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000010', 'c9999999-9999-9999-9999-999999999999', 'Leader post in Year 10'),
  ('d1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000010', 'c4444444-4444-4444-4444-444444444444', 'Feeling low lately');

insert into public.prayer_requests (id, author_id, group_id, audience, body) values
  ('f1000000-0000-0000-0000-000000000001', 'c1111111-1111-1111-1111-111111111111', 'b1000000-0000-0000-0000-000000000010', 'all', 'Waiting for a leader'),
  ('f1000000-0000-0000-0000-000000000002', 'c1111111-1111-1111-1111-111111111111', 'b1000000-0000-0000-0000-000000000010', 'all', 'Archived before approval');
update public.prayer_requests set status = 'archived' where id = 'f1000000-0000-0000-0000-000000000002';

insert into public.join_codes (member_id, code_hash, purpose, expires_at)
values ('c3333333-3333-3333-3333-333333333333', 'test-hash', 'reset', now() + interval '1 day');

create function pg_temp.act_as(p_sub uuid, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;

-- Youth A (Sam, Year 10)
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111', 'aal1');
set local role authenticated;

select is((select count(*)::int from public.posts where group_id = 'b1000000-0000-0000-0000-000000000010'), 3,
  'Youth sees posts in their own group');
select is((select count(*)::int from public.posts where id = 'd1000000-0000-0000-0000-000000000002'), 0,
  'Youth cannot see another group''s post');
select throws_ok($$select count(*) from public.join_codes$$, '42501', null, 'Youth cannot read join codes');
select is((select count(*)::int from public.members), 1, 'Youth reads only their own member record');
select is((select count(*)::int from public.consents), 0, 'Youth cannot read consent records');
select throws_ok(
  $$insert into public.posts (group_id, author_id, body) values ('b1000000-0000-0000-0000-000000000009', 'c1111111-1111-1111-1111-111111111111', 'x')$$,
  '42501', null, 'Youth cannot post into another group');
select throws_ok($$select * from public.peek_code('test-hash')$$, '42501', null,
  'Youth cannot call server-only code functions');
select is((select count(*)::int from public.people where group_id is not null), 3,
  'Youth sees names in their own group only (Sam, Aiden, Mia; not Grace in Year 9)');
select throws_ok($$select public.consent_current('c2222222-2222-2222-2222-222222222222')$$, '42883', null,
  'Nobody can ask about another member''s consent from outside');

select throws_ok(
  $$update public.prayer_requests set status = 'answered' where id = 'f1000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'A request for all of Ignite can''t skip the leader check');
update public.prayer_requests set status = 'active' where id = 'f1000000-0000-0000-0000-000000000002';
select is((select status::text from public.prayer_requests where id = 'f1000000-0000-0000-0000-000000000002'), 'waiting',
  'Putting an archived all-Ignite request back sends it to a leader again');

insert into public.reports (target_type, target_id, reason, reporter_id)
values ('post', 'd1000000-0000-0000-0000-000000000001', 'spam', 'c1111111-1111-1111-1111-111111111111');
select is((select count(*)::int from public.posts where id = 'd1000000-0000-0000-0000-000000000001'), 0,
  'One report hides the post from youth straight away');

insert into public.reports (target_type, target_id, reason, reporter_id)
values ('post', 'd1000000-0000-0000-0000-000000000004', 'worried', 'c1111111-1111-1111-1111-111111111111');
select is((select count(*)::int from public.posts where id = 'd1000000-0000-0000-0000-000000000004'), 1,
  'A welfare concern leaves the post visible');

insert into public.reports (target_type, target_id, reason, reporter_id)
values ('post', 'd1000000-0000-0000-0000-000000000003', 'unkind', 'c1111111-1111-1111-1111-111111111111');
select is((select count(*)::int from public.reports), 0, 'Youth cannot read reports');

-- Tries to make the report look already passed by a leader (checked below as a leader).
insert into public.reports (target_type, target_id, reason, reporter_id, passed_by, passed_at)
values ('post', 'd1000000-0000-0000-0000-000000000003', 'spam', 'c1111111-1111-1111-1111-111111111111',
        'c9999999-9999-9999-9999-999999999999', now());

-- Youth C (Aiden, lapsed consent)
reset role;
select pg_temp.act_as('a3333333-3333-3333-3333-333333333333', 'aal1');
set local role authenticated;
select throws_ok(
  $$insert into public.posts (group_id, author_id, body) values ('b1000000-0000-0000-0000-000000000010', 'c3333333-3333-3333-3333-333333333333', 'x')$$,
  '42501', null, 'Posting pauses when consent has lapsed');

-- Leader without two-step verification
reset role;
select pg_temp.act_as('a9999999-9999-9999-9999-999999999999', 'aal1');
set local role authenticated;
select is(public.is_leader(), false, 'A leader without two-step verification is not treated as a leader');
select is((select count(*)::int from public.reports), 0, 'Leader without two-step verification cannot read reports');

-- Leader with two-step verification
reset role;
select pg_temp.act_as('a9999999-9999-9999-9999-999999999999', 'aal2');
set local role authenticated;
select is((select count(*)::int from public.posts where hidden_at is not null and id::text like 'd1000000-%'), 2, 'Leader sees hidden posts');
select throws_ok(
  $$select public.decide_reports('post', 'd1000000-0000-0000-0000-000000000003', 'restored')$$,
  '42501', null, 'A leader cannot decide a report about their own post');
select is((select count(*)::int from public.reports where target_id = 'd1000000-0000-0000-0000-000000000003' and passed_by is not null), 0,
  'A new report can''t arrive already passed');
select lives_ok(
  $$select public.decide_reports('post', 'd1000000-0000-0000-0000-000000000003', 'passed')$$,
  'A leader can pass a report about their own post to another leader');
select is((select count(*)::int from public.reports
            where target_id = 'd1000000-0000-0000-0000-000000000003' and decision is null
              and passed_by = 'c9999999-9999-9999-9999-999999999999' and passed_at is not null), 2,
  'Passing is remembered and the reports stay open');
select throws_ok(
  $$select public.decide_reports('post', 'd1000000-0000-0000-0000-000000000003', 'removed')$$,
  '42501', null, 'After passing, the author leader still cannot decide it');

-- Another leader with two-step verification
reset role;
select pg_temp.act_as('a8888888-8888-8888-8888-888888888888', 'aal2');
set local role authenticated;
select lives_ok(
  $$select public.decide_reports('post', 'd1000000-0000-0000-0000-000000000003', 'restored')$$,
  'Another leader can decide a passed report');
select is((select count(*)::int from public.reports
            where target_id = 'd1000000-0000-0000-0000-000000000003' and decision = 'restored'
              and decided_by = 'c8888888-8888-8888-8888-888888888888'), 2,
  'The other leader''s decision closes every report on the item');

-- Signed out
reset role;
set local role anon;
select throws_ok($$select count(*) from public.posts$$, '42501', null, 'Nobody signed out can read posts');

reset role;
select * from finish();
rollback;
