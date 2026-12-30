-- Access-rule tests: each role sees only what it should.
-- Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(77);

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
select is((select count(*)::int from public.people
            where group_id in ('b1000000-0000-0000-0000-000000000010', 'b1000000-0000-0000-0000-000000000009')), 3,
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

-- ---------------------------------------------------------------------------
-- Prayer replies: leaders edit and delete their own; the old text is kept in the
-- action log (migration 20261231020000_prayer_reply_edit). 10 tests.
-- ---------------------------------------------------------------------------
reset role;
insert into public.prayer_requests (id, author_id, group_id, audience, body) values
  ('f7000000-0000-0000-0000-000000000001', 'c1111111-1111-1111-1111-111111111111', 'b1000000-0000-0000-0000-000000000010', 'group', 'Exams next week');
insert into public.prayer_replies (id, prayer_id, author_id, body) values
  ('e7000000-0000-0000-0000-000000000001', 'f7000000-0000-0000-0000-000000000001', 'c9999999-9999-9999-9999-999999999999', 'Josh first words'),
  ('e7000000-0000-0000-0000-000000000002', 'f7000000-0000-0000-0000-000000000001', 'c8888888-8888-8888-8888-888888888888', 'Priya words');

-- Youth A (Sam) can see the replies on their request but can't change them.
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111', 'aal1');
set local role authenticated;
update public.prayer_replies set body = 'changed by youth' where id = 'e7000000-0000-0000-0000-000000000001';
delete from public.prayer_replies where id = 'e7000000-0000-0000-0000-000000000002';
reset role;
select is((select body from public.prayer_replies where id = 'e7000000-0000-0000-0000-000000000001'), 'Josh first words',
  'Youth cannot edit a leader''s prayer reply');
select is((select count(*)::int from public.prayer_replies where id = 'e7000000-0000-0000-0000-000000000002'), 1,
  'Youth cannot delete a leader''s prayer reply');

-- Leader Josh with two-step verification
select pg_temp.act_as('a9999999-9999-9999-9999-999999999999', 'aal2');
set local role authenticated;
select lives_ok(
  $$update public.prayer_replies set body = 'Josh better words' where id = 'e7000000-0000-0000-0000-000000000001'$$,
  'A leader can edit their own prayer reply');
select ok((select body = 'Josh better words' and edited_at is not null from public.prayer_replies
            where id = 'e7000000-0000-0000-0000-000000000001'),
  'The edit is saved and marked as edited');
select is((select count(*)::int from public.audit_log
            where action = 'prayer_reply_edited' and actor_id = 'c9999999-9999-9999-9999-999999999999'
              and detail = 'on a request from Sam K.: "Josh first words"'), 1,
  'The old text of an edited reply is kept in the action log');
update public.prayer_replies set body = 'changed by Josh' where id = 'e7000000-0000-0000-0000-000000000002';
delete from public.prayer_replies where id = 'e7000000-0000-0000-0000-000000000002';
select is((select body from public.prayer_replies where id = 'e7000000-0000-0000-0000-000000000002'), 'Priya words',
  'A leader cannot edit or delete another leader''s reply');
select is((select edited_at from public.prayer_replies where id = 'e7000000-0000-0000-0000-000000000002'), null,
  'Another leader''s reply is not marked as edited');
select throws_ok(
  $$update public.prayer_replies set author_id = 'c8888888-8888-8888-8888-888888888888' where id = 'e7000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'A reply can''t be moved to another author');
delete from public.prayer_replies where id = 'e7000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.prayer_replies where id = 'e7000000-0000-0000-0000-000000000001'), 0,
  'A leader can delete their own prayer reply');
select is((select count(*)::int from public.audit_log
            where action = 'prayer_reply_deleted' and actor_id = 'c9999999-9999-9999-9999-999999999999'
              and detail = 'on a request from Sam K.: "Josh better words"'), 1,
  'The text of a deleted reply is kept in the action log');

-- ---------------------------------------------------------------------------
-- Managing groups (migration 20261231010000_manage_groups). 10 tests.
-- ---------------------------------------------------------------------------
reset role;
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111', 'aal1');
set local role authenticated;
select throws_ok($$select public.create_group('Sam''s group')$$, '42501', null, 'Youth cannot create a group');
select throws_ok(
  $$select public.move_member('c1111111-1111-1111-1111-111111111111', 'b1000000-0000-0000-0000-000000000009')$$,
  '42501', null, 'Youth cannot move anyone between groups');

reset role;
select pg_temp.act_as('a9999999-9999-9999-9999-999999999999', 'aal2');
set local role authenticated;
select isnt(public.create_group('Jay’s Boys'), null, 'A leader can create a group');
select lives_ok(
  $$select public.rename_group((select id from public.groups where name = 'Jay’s Boys'), 'Linda C’s Group')$$,
  'A leader can rename a group');
select is((select count(*)::int from public.groups where name = 'Linda C’s Group' and archived_at is null), 1,
  'The new name is saved');
select throws_ok($$select public.retire_group('b1000000-0000-0000-0000-000000000010')$$, '55006', null,
  'A group with people in it can''t be retired');
select lives_ok(
  $$select public.retire_group((select id from public.groups where name = 'Linda C’s Group'))$$,
  'An empty group can be retired');
select isnt(public.create_group('Linda C’s Group'), null, 'A retired group''s name can be used again');
select throws_ok(
  $$select public.add_member('Ella', 'T',
      (select id from public.groups where name = 'Linda C’s Group' and archived_at is not null),
      '12-14', public.today_sydney())$$,
  '22023', null, 'Nobody can be added to a retired group');
select throws_ok(
  $$select public.restore_group((select id from public.groups where name = 'Linda C’s Group' and archived_at is not null))$$,
  '23505', null, 'A retired group can''t come back while its name is in use');

-- ---------------------------------------------------------------------------
-- Campfire (migration 20261231040000_campfire). 10 tests.
-- Grace (the only young person in Year 9) has read every day so far this week;
-- nobody in Year 10 has. The empty 'Linda C’s Group' from above has no fire.
-- ---------------------------------------------------------------------------
reset role;
insert into public.reading_days (member_id, day)
select 'c2222222-2222-2222-2222-222222222222', d::date
from generate_series(
  public.today_sydney() - (extract(isodow from public.today_sydney())::int - 1),
  public.today_sydney(), interval '1 day') d;

select pg_temp.act_as('a1111111-1111-1111-1111-111111111111', 'aal1');
set local role authenticated;
select is((select group_id from public.campfire_week() where is_mine), 'b1000000-0000-0000-0000-000000000010'::uuid,
  'A young person''s own group is marked as theirs on the campfire');
select is((select count(*)::int from public.campfire_week() where is_mine), 1,
  'Only one group is marked as theirs');
select is((select count(*)::int from public.campfire_week() where group_id is null and group_name = 'Ignite'), 1,
  'The campfire includes one Ignite-wide fire');
select is((select count(*)::int from public.campfire_week() where group_name like 'Linda%'), 0,
  'A group with nobody in it has no fire');
select is((select level from public.campfire_week() where group_id = 'b1000000-0000-0000-0000-000000000009'), 3::smallint,
  'Reading every day this week makes a blazing fire');
select is((select level from public.campfire_week() where group_id = 'b1000000-0000-0000-0000-000000000010'), 0::smallint,
  'A group where nobody has read yet still shows embers');
select is(
  -- Only this test's own groups: the linked project also has real groups.
  (select array_agg(group_id::text) from public.campfire_week()
    where group_id in ('b1000000-0000-0000-0000-000000000009', 'b1000000-0000-0000-0000-000000000010')),
  array['b1000000-0000-0000-0000-000000000010', 'b1000000-0000-0000-0000-000000000009'],
  'Groups come in their normal order, never sorted by fire size');

reset role;
select pg_temp.act_as('a9999999-9999-9999-9999-999999999999', 'aal2');
set local role authenticated;
select is((select count(*)::int from public.campfire_week() where is_mine), 0,
  'A leader sees the campfire with no group marked as theirs');

reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;
select throws_ok($$select * from public.campfire_week()$$, '42501', null,
  'Nobody signed out can see the campfire');

reset role;
select is(
  (select proargnames from pg_proc where oid = 'public.campfire_week()'::regprocedure),
  array['group_id', 'group_name', 'sort', 'level', 'is_mine'],
  'The campfire returns only group, name, order, size and "mine": no counts or names of people');

-- ---------------------------------------------------------------------------
-- Catching up on readings (migration 20261231030000_reading_question_catchup). 3 tests.
-- A reading can be saved for Monday of this week up to today, or yesterday (a late
-- Sunday night). Written so it passes on any day of the week: on a Monday, "Monday of
-- this week" is today, and "last week" is two days ago.
-- ---------------------------------------------------------------------------
reset role;
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111', 'aal1');
set local role authenticated;
select lives_ok(
  $$insert into public.reading_days (member_id, day)
    values ('c1111111-1111-1111-1111-111111111111', date_trunc('week', public.today_sydney()::timestamp)::date)$$,
  'Youth can mark a reading from earlier this week (Monday)');
select throws_ok(
  $$insert into public.reading_days (member_id, day)
    values ('c1111111-1111-1111-1111-111111111111',
            least(date_trunc('week', public.today_sydney()::timestamp)::date, public.today_sydney() - 1) - 1)$$,
  '42501', null, 'Youth cannot mark a reading from last week (before Monday and before yesterday)');
select throws_ok(
  $$insert into public.reading_days (member_id, day)
    values ('c1111111-1111-1111-1111-111111111111', public.today_sydney() + 1)$$,
  '42501', null, 'Youth cannot mark tomorrow''s reading');

-- ---------------------------------------------------------------------------
-- Group leaders and avatars (migration 20270101000100_group_leaders_and_avatars). 18 tests.
-- Ruth leads Year 9. She uses the youth app in her own group, sees every "Leaders only"
-- request and can reply to it, but only with two-step verification (aal2).
-- ---------------------------------------------------------------------------
reset role;
insert into auth.users (id, email) values ('a7777777-7777-7777-7777-777777777777', 'group-leader@test.invalid');
insert into public.members (id, auth_user_id, role, first_name, last_initial, group_id, age_band) values
  ('c7777777-7777-7777-7777-777777777777', 'a7777777-7777-7777-7777-777777777777', 'group_leader', 'Ruth', 'M', 'b1000000-0000-0000-0000-000000000009', null);
insert into public.prayer_requests (id, author_id, group_id, audience, body) values
  ('f2000000-0000-0000-0000-000000000001', 'c1111111-1111-1111-1111-111111111111', 'b1000000-0000-0000-0000-000000000010', 'leaders', 'Leaders only, from Sam in Year 10'),
  ('f2000000-0000-0000-0000-000000000002', 'c2222222-2222-2222-2222-222222222222', 'b1000000-0000-0000-0000-000000000009', 'group', 'Year 9 group request'),
  ('f2000000-0000-0000-0000-000000000003', 'c4444444-4444-4444-4444-444444444444', 'b1000000-0000-0000-0000-000000000010', 'group', 'Year 10 group request');

-- Without two-step verification: no extra access.
select pg_temp.act_as('a7777777-7777-7777-7777-777777777777', 'aal1');
set local role authenticated;
select is(public.is_group_leader(), false, 'A group leader without two-step verification isn''t treated as one');
select is((select count(*)::int from public.prayer_requests where id = 'f2000000-0000-0000-0000-000000000001'), 0,
  'Without two-step verification a group leader can''t see Leaders-only requests');

-- With two-step verification.
reset role;
select pg_temp.act_as('a7777777-7777-7777-7777-777777777777', 'aal2');
set local role authenticated;
select is(public.is_group_leader(), true, 'A group leader with two-step verification is one');
select is(public.is_leader(), false, 'A group leader is not a full leader (no console access)');
select is((select count(*)::int from public.prayer_requests where id = 'f2000000-0000-0000-0000-000000000001'), 1,
  'A group leader sees Leaders-only requests from any group');
select is((select count(*)::int from public.prayer_requests where id = 'f2000000-0000-0000-0000-000000000002'), 1,
  'A group leader sees their own group''s requests');
select is((select count(*)::int from public.prayer_requests where id = 'f2000000-0000-0000-0000-000000000003'), 0,
  'A group leader can''t see another group''s requests');
select is((select count(*)::int from public.prayer_requests where status = 'waiting'), 0,
  'A group leader can''t see requests waiting for a leader''s check');
select is((select count(*)::int from public.posts where group_id = 'b1000000-0000-0000-0000-000000000010'), 0,
  'A group leader can''t see another group''s posts');
select is((select count(*)::int from public.reports), 0, 'A group leader can''t read reports');
select is((select count(*)::int from public.members), 1, 'A group leader reads only their own member record');
select is((select count(*)::int from public.people where id = 'c1111111-1111-1111-1111-111111111111'), 1,
  'A group leader sees the name on a Leaders-only request');
select lives_ok(
  $$insert into public.prayer_replies (prayer_id, author_id, body)
    values ('f2000000-0000-0000-0000-000000000001', 'c7777777-7777-7777-7777-777777777777', 'Praying for you, Sam')$$,
  'A group leader can reply to a Leaders-only request');
select lives_ok(
  $$insert into public.prayer_replies (prayer_id, author_id, body)
    values ('f2000000-0000-0000-0000-000000000002', 'c7777777-7777-7777-7777-777777777777', 'Praying, Grace')$$,
  'A group leader can reply to a request in their own group');
select throws_ok(
  $$insert into public.prayer_replies (prayer_id, author_id, body)
    values ('f2000000-0000-0000-0000-000000000003', 'c7777777-7777-7777-7777-777777777777', 'x')$$,
  '42501', null, 'A group leader can''t reply to another group''s request');
select lives_ok(
  $$insert into public.posts (group_id, author_id, body)
    values ('b1000000-0000-0000-0000-000000000009', 'c7777777-7777-7777-7777-777777777777', 'Hi Year 9')$$,
  'A group leader can post in their own group without a consent form');
select throws_ok($$select public.set_my_avatar('dragon')$$, '23514', null, 'Only avatars from the fixed list are allowed');

-- Youth: Grace (Year 9) can't see Sam's Leaders-only request.
reset role;
select pg_temp.act_as('a2222222-2222-2222-2222-222222222222', 'aal1');
set local role authenticated;
select is((select count(*)::int from public.prayer_requests where id = 'f2000000-0000-0000-0000-000000000001'), 0,
  'Youth can''t see someone else''s Leaders-only request');

reset role;
select * from finish();
rollback;
