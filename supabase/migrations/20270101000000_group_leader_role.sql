-- Group leaders (1 January 2027): a second kind of leader.
--
-- The new enum value is added in its own migration because Postgres can't use a new
-- enum value in the same transaction that adds it. The rules that use it follow in
-- 20270101000100_group_leaders_and_avatars.sql.
alter type public.member_role add value if not exists 'group_leader';
