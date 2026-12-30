-- Ignite youth app: launch schema, access rules and server functions.
-- Every table has row-level security on. With no policy, access is denied.
-- Times are stored in UTC; "today" means today in Sydney.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.member_role as enum ('youth', 'leader');
create type public.age_band as enum ('12-14', '15-18');
create type public.code_purpose as enum ('join', 'reset');
create type public.prayer_audience as enum ('group', 'leaders', 'all');
create type public.prayer_status as enum ('waiting', 'active', 'answered', 'archived');
create type public.report_target as enum ('post', 'reply', 'prayer');
create type public.report_reason as enum ('unkind', 'spam', 'worried');
create type public.report_decision as enum ('restored', 'removed', 'closed', 'passed');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 40),
  sort smallint not null default 0,
  created_at timestamptz not null default now()
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  role public.member_role not null default 'youth',
  first_name text not null check (char_length(first_name) between 1 and 30),
  last_initial text not null check (last_initial ~ '^[A-Z]$'),
  display_name text generated always as (first_name || ' ' || last_initial || '.') stored,
  group_id uuid references public.groups (id) on delete restrict,
  age_band public.age_band,
  username text unique check (username ~ '^[a-z0-9._]{3,20}$'),
  joined_at timestamptz,
  created_by uuid references public.members (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint youth_need_group check (role = 'leader' or (group_id is not null and age_band is not null))
);

-- The date the signed paper form was received. The paper form is the record.
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  received_on date not null,
  recorded_by uuid references public.members (id) on delete set null,
  created_at timestamptz not null default now()
);

-- One-time codes. Only a hash is stored; the plain code is shown to the leader once.
create table public.join_codes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  code_hash text not null unique,
  purpose public.code_purpose not null default 'join',
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid references public.members (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Wrong-code attempts per device, for the 5-try lock. key_hash never holds a raw IP.
create table public.join_attempts (
  id bigint generated always as identity primary key,
  key_hash text not null,
  ok boolean not null,
  at timestamptz not null default now()
);
create index join_attempts_key_at on public.join_attempts (key_hash, at desc);

create table public.reading_plan (
  day date primary key,
  passage_ref text check (passage_ref is null or char_length(passage_ref) between 3 and 60),
  challenge text check (challenge is null or char_length(challenge) <= 140),
  talk text check (talk is null or char_length(talk) <= 240),
  updated_by uuid references public.members (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.reading_days (
  member_id uuid not null references public.members (id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (member_id, day)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  author_id uuid not null references public.members (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index posts_group_created on public.posts (group_id, created_at desc);

create table public.replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.members (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index replies_post on public.replies (post_id, created_at);

create table public.post_praying (
  post_id uuid not null references public.posts (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  primary key (post_id, member_id)
);

create table public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.members (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  audience public.prayer_audience not null default 'group',
  status public.prayer_status not null default 'active',
  body text not null check (char_length(body) between 1 and 400),
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  status_changed_at timestamptz not null default now()
);
create index prayer_requests_group on public.prayer_requests (group_id, created_at desc);

-- Only leaders reply to prayer requests; replies are seen by everyone who can see the request.
create table public.prayer_replies (
  id uuid primary key default gen_random_uuid(),
  prayer_id uuid not null references public.prayer_requests (id) on delete cascade,
  author_id uuid not null references public.members (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);

create table public.prayer_praying (
  prayer_id uuid not null references public.prayer_requests (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  primary key (prayer_id, member_id)
);

-- Reports outlive the reported item and accounts: they are safeguarding records.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  target_type public.report_target not null,
  target_id uuid not null,
  target_author_id uuid references public.members (id) on delete set null,
  target_author_name text,
  target_snapshot text,
  reason public.report_reason not null,
  reporter_id uuid references public.members (id) on delete set null,
  reporter_name text,
  created_at timestamptz not null default now(),
  decision public.report_decision,
  decided_by uuid references public.members (id) on delete set null,
  decided_at timestamptz,
  steps text[],
  note text check (note is null or char_length(note) <= 2000)
);
create index reports_open on public.reports (target_type, target_id) where decision is null;

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.members (id) on delete set null,
  actor_name text,
  action text not null,
  detail text,
  at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so policies can call them without recursion)
-- ---------------------------------------------------------------------------
create function public.today_sydney() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Australia/Sydney')::date
$$;

create function public.my_member_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select m.id from public.members m where m.auth_user_id = auth.uid()
$$;

create function public.my_group_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select m.group_id from public.members m where m.auth_user_id = auth.uid()
$$;

-- A leader counts as a leader only after two-step verification (aal2).
create function public.is_leader() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.members m where m.auth_user_id = auth.uid() and m.role = 'leader')
$$;

-- Posting is allowed only while the latest signed consent form is under 12 months old.
create function public.consent_current(p_member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.consents c
    where c.member_id = p_member
      and c.received_on > public.today_sydney() - interval '1 year'
  ) or exists (select 1 from public.members m where m.id = p_member and m.role = 'leader')
$$;

create function public.log_action(p_action text, p_detail text) returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, actor_name, action, detail)
  select m.id, m.display_name, p_action, p_detail
  from (select 1) x left join public.members m on m.auth_user_id = auth.uid()
$$;

-- Names others may see: display name and role only, never username or age.
create view public.people
with (security_barrier = true) as
  select m.id, m.display_name, m.role, m.group_id
  from public.members m
  where m.role = 'leader'
     or m.group_id = public.my_group_id()
     or public.is_leader();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.groups enable row level security;
alter table public.members enable row level security;
alter table public.consents enable row level security;
alter table public.join_codes enable row level security;
alter table public.join_attempts enable row level security;
alter table public.reading_plan enable row level security;
alter table public.reading_days enable row level security;
alter table public.posts enable row level security;
alter table public.replies enable row level security;
alter table public.post_praying enable row level security;
alter table public.prayer_requests enable row level security;
alter table public.prayer_replies enable row level security;
alter table public.prayer_praying enable row level security;
alter table public.reports enable row level security;
alter table public.audit_log enable row level security;

-- join_codes and join_attempts have no policies: only security-definer functions
-- and the server's secret key reach them.

create policy groups_read on public.groups for select to authenticated using (true);
create policy groups_write on public.groups for all to authenticated
  using (public.is_leader()) with check (public.is_leader());

create policy members_read on public.members for select to authenticated
  using (auth_user_id = auth.uid() or public.is_leader());
create policy members_write on public.members for all to authenticated
  using (public.is_leader()) with check (public.is_leader());

create policy consents_leaders on public.consents for all to authenticated
  using (public.is_leader()) with check (public.is_leader());

create policy plan_read on public.reading_plan for select to authenticated using (true);
create policy plan_write on public.reading_plan for all to authenticated
  using (public.is_leader()) with check (public.is_leader());

create policy days_read on public.reading_days for select to authenticated
  using (member_id = public.my_member_id() or public.is_leader());
create policy days_insert on public.reading_days for insert to authenticated
  with check (member_id = public.my_member_id() and day <= public.today_sydney() and day >= public.today_sydney() - 1);
create policy days_delete on public.reading_days for delete to authenticated
  using (member_id = public.my_member_id());

create policy posts_read on public.posts for select to authenticated
  using (public.is_leader() or (hidden_at is null and group_id = public.my_group_id()));
create policy posts_insert on public.posts for insert to authenticated
  with check (
    author_id = public.my_member_id()
    and (group_id = public.my_group_id() or public.is_leader())
    and hidden_at is null
    and public.consent_current(author_id)
  );
create policy posts_delete on public.posts for delete to authenticated
  using (author_id = public.my_member_id() or public.is_leader());

create policy replies_read on public.replies for select to authenticated
  using (
    public.is_leader()
    or (hidden_at is null and exists (select 1 from public.posts p where p.id = post_id))
  );
create policy replies_insert on public.replies for insert to authenticated
  with check (
    author_id = public.my_member_id()
    and hidden_at is null
    and exists (select 1 from public.posts p where p.id = post_id)
    and public.consent_current(author_id)
  );
create policy replies_delete on public.replies for delete to authenticated
  using (author_id = public.my_member_id() or public.is_leader());

create policy post_praying_read on public.post_praying for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
create policy post_praying_insert on public.post_praying for insert to authenticated
  with check (member_id = public.my_member_id() and exists (select 1 from public.posts p where p.id = post_id));
create policy post_praying_delete on public.post_praying for delete to authenticated
  using (member_id = public.my_member_id());

create policy prayers_read on public.prayer_requests for select to authenticated
  using (
    author_id = public.my_member_id()
    or public.is_leader()
    or (
      hidden_at is null
      and status in ('active', 'answered')
      and (audience = 'all' or (audience = 'group' and group_id = public.my_group_id()))
    )
  );
create policy prayers_insert on public.prayer_requests for insert to authenticated
  with check (
    author_id = public.my_member_id()
    and group_id = public.my_group_id()
    and hidden_at is null
    and public.consent_current(author_id)
  );
create policy prayers_update_own on public.prayer_requests for update to authenticated
  using (author_id = public.my_member_id())
  with check (author_id = public.my_member_id() and status in ('active', 'answered', 'archived', 'waiting'));
create policy prayers_update_leader on public.prayer_requests for update to authenticated
  using (public.is_leader()) with check (public.is_leader());
create policy prayers_delete on public.prayer_requests for delete to authenticated
  using (author_id = public.my_member_id() or public.is_leader());

create policy prayer_replies_read on public.prayer_replies for select to authenticated
  using (exists (select 1 from public.prayer_requests r where r.id = prayer_id));
create policy prayer_replies_insert on public.prayer_replies for insert to authenticated
  with check (public.is_leader() and author_id = public.my_member_id());

create policy prayer_praying_read on public.prayer_praying for select to authenticated
  using (exists (select 1 from public.prayer_requests r where r.id = prayer_id));
create policy prayer_praying_insert on public.prayer_praying for insert to authenticated
  with check (member_id = public.my_member_id() and exists (select 1 from public.prayer_requests r where r.id = prayer_id));
create policy prayer_praying_delete on public.prayer_praying for delete to authenticated
  using (member_id = public.my_member_id());

create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = public.my_member_id() and decision is null);
create policy reports_read on public.reports for select to authenticated
  using (public.is_leader());

create policy audit_read on public.audit_log for select to authenticated
  using (public.is_leader());

-- Table permissions, granted explicitly (the project doesn't grant them automatically).
-- Permissions say which operations a role may attempt; the policies above decide which rows.
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on public.groups, public.members, public.consents, public.reading_plan to authenticated;
grant select, insert, delete on public.reading_days, public.posts, public.replies, public.post_praying,
  public.prayer_praying to authenticated;
grant select, insert, delete on public.prayer_requests to authenticated;
-- Only the status of a request can change (answered, archived; leaders approve).
grant update (status) on public.prayer_requests to authenticated;
grant select, insert on public.prayer_replies, public.reports to authenticated;
grant select on public.audit_log, public.people to authenticated;
-- join_codes and join_attempts: nothing for signed-in users.

-- The server's secret key (Join and passcode resets only).
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
-- Nobody signed out (anon) gets anything.

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- A request for all of Ignite waits for a leader; members can't approve their own.
create function public.prayer_status_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.status := case when new.audience = 'all' then 'waiting' else 'active' end;
  elsif new.status is distinct from old.status then
    if not public.is_leader() and (new.status = 'waiting' or old.status = 'waiting' and new.status = 'active') then
      raise exception 'Only a leader can approve a request for all of Ignite' using errcode = '42501';
    end if;
    new.status_changed_at := now();
  end if;
  return new;
end $$;
create trigger prayer_status_guard before insert or update on public.prayer_requests
  for each row execute function public.prayer_status_guard();

-- A report fills in its record from the database (never from the client) and,
-- unless it's a welfare concern, hides the item straight away.
create function public.report_fill_and_hide() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_author uuid;
  v_body text;
  v_group uuid;
  v_all boolean := false;
begin
  if new.target_type = 'post' then
    select author_id, body, group_id into v_author, v_body, v_group from public.posts where id = new.target_id;
  elsif new.target_type = 'reply' then
    select r.author_id, r.body, p.group_id into v_author, v_body, v_group
      from public.replies r join public.posts p on p.id = r.post_id where r.id = new.target_id;
  else
    select author_id, body, group_id, audience = 'all' into v_author, v_body, v_group, v_all
      from public.prayer_requests where id = new.target_id;
  end if;
  -- Only something the reporter can see may be reported.
  if v_author is null or not (v_all or v_group = public.my_group_id() or public.is_leader()) then
    raise exception 'Nothing to report' using errcode = 'P0002';
  end if;

  new.target_author_id := v_author;
  new.target_author_name := (select display_name from public.members where id = v_author);
  new.target_snapshot := v_body;
  new.reporter_name := (select display_name from public.members where id = new.reporter_id);
  new.decision := null; new.decided_by := null; new.decided_at := null;

  if new.reason <> 'worried' then
    if new.target_type = 'post' then
      update public.posts set hidden_at = coalesce(hidden_at, now()) where id = new.target_id;
    elsif new.target_type = 'reply' then
      update public.replies set hidden_at = coalesce(hidden_at, now()) where id = new.target_id;
    else
      update public.prayer_requests set hidden_at = coalesce(hidden_at, now()) where id = new.target_id;
    end if;
  end if;
  return new;
end $$;
create trigger report_fill_and_hide before insert on public.reports
  for each row execute function public.report_fill_and_hide();

-- ---------------------------------------------------------------------------
-- Leader functions
-- ---------------------------------------------------------------------------

-- Store a new one-time code (the app generates it and passes only the hash).
-- Any earlier unused code of the same purpose for that member stops working.
create function public.create_member_code(p_member uuid, p_code_hash text, p_purpose public.code_purpose)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_expires timestamptz := now() + case when p_purpose = 'join' then interval '7 days' else interval '1 day' end;
  v_name text;
  v_joined boolean;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  select display_name, auth_user_id is not null into v_name, v_joined from public.members where id = p_member;
  if v_name is null then
    raise exception 'No such member' using errcode = 'P0002';
  end if;
  if p_purpose = 'join' and v_joined then
    raise exception 'Already joined: use a passcode reset code' using errcode = '22023';
  end if;
  if p_purpose = 'reset' and not v_joined then
    raise exception 'Not joined yet: issue a join code' using errcode = '22023';
  end if;

  update public.join_codes set used_at = now()
   where member_id = p_member and purpose = p_purpose and used_at is null;
  insert into public.join_codes (member_id, code_hash, purpose, expires_at, created_by)
  values (p_member, p_code_hash, p_purpose, v_expires, public.my_member_id());

  perform public.log_action(
    case when p_purpose = 'join' then 'code_issued' else 'reset_code_issued' end, v_name);
  return v_expires;
end $$;

-- For the People list: the newest unused join code per member, without the code itself.
create function public.join_code_status()
returns table (member_id uuid, expires_at timestamptz, expired boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  return query
    select distinct on (c.member_id) c.member_id, c.expires_at, c.expires_at < now()
    from public.join_codes c
    where c.purpose = 'join' and c.used_at is null
    order by c.member_id, c.created_at desc;
end $$;

-- Add a youth member after the signed consent form is in.
create function public.add_member(
  p_first_name text, p_last_initial text, p_group uuid, p_age public.age_band, p_consent_on date)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  if p_consent_on is null or p_consent_on > public.today_sydney() or p_consent_on < public.today_sydney() - interval '1 year' then
    raise exception 'Consent date must be within the last 12 months' using errcode = '22023';
  end if;
  insert into public.members (role, first_name, last_initial, group_id, age_band, created_by)
  values ('youth', p_first_name, upper(p_last_initial), p_group, p_age, public.my_member_id())
  returning id into v_id;
  insert into public.consents (member_id, received_on, recorded_by)
  values (v_id, p_consent_on, public.my_member_id());
  perform public.log_action('member_added', p_first_name || ' ' || upper(p_last_initial) || '.');
  return v_id;
end $$;

-- Decide every open report on one item at once (repeat reports are grouped).
-- A leader can't decide a report about their own post or reply.
create function public.decide_reports(
  p_target_type public.report_target, p_target_id uuid, p_decision public.report_decision,
  p_steps text[] default null, p_note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.my_member_id();
  v_author uuid;
  v_name text;
  v_concern boolean;
begin
  if not public.is_leader() then
    raise exception 'Leaders only' using errcode = '42501';
  end if;
  select target_author_id, target_author_name, bool_or(reason = 'worried')
    into v_author, v_name, v_concern
    from public.reports
   where target_type = p_target_type and target_id = p_target_id and decision is null
   group by target_author_id, target_author_name;
  if not found then
    raise exception 'No open reports on this item' using errcode = 'P0002';
  end if;
  if v_author = v_me and p_decision <> 'passed' then
    raise exception 'Another leader must review a report about your own post' using errcode = '42501';
  end if;
  if p_decision = 'closed' and (p_note is null or btrim(p_note) = '' or coalesce(array_length(p_steps, 1), 0) = 0) then
    raise exception 'Record the steps taken and a note' using errcode = '22023';
  end if;

  if p_decision = 'removed' then
    if p_target_type = 'post' then delete from public.posts where id = p_target_id;
    elsif p_target_type = 'reply' then delete from public.replies where id = p_target_id;
    else delete from public.prayer_requests where id = p_target_id; end if;
  elsif p_decision = 'restored' then
    if p_target_type = 'post' then update public.posts set hidden_at = null where id = p_target_id;
    elsif p_target_type = 'reply' then update public.replies set hidden_at = null where id = p_target_id;
    else update public.prayer_requests set hidden_at = null where id = p_target_id; end if;
  end if;

  if p_decision = 'passed' then
    perform public.log_action('report_passed', 'about ' || coalesce(v_name, 'a deleted account'));
    return;
  end if;

  update public.reports
     set decision = p_decision, decided_by = v_me, decided_at = now(),
         steps = coalesce(p_steps, steps), note = coalesce(p_note, note)
   where target_type = p_target_type and target_id = p_target_id and decision is null
     and (p_decision <> 'closed' or reason = 'worried');

  perform public.log_action('report_' || p_decision::text, 'about ' || coalesce(v_name, 'a deleted account'));
end $$;

-- ---------------------------------------------------------------------------
-- Server-only functions (called with the secret key during Join and resets)
-- ---------------------------------------------------------------------------

-- What a code belongs to, without using it. Returns nothing for an unknown code.
create function public.peek_code(p_code_hash text)
returns table (member_id uuid, display_name text, group_name text, purpose public.code_purpose, state text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.display_name, g.name, c.purpose,
         case when c.used_at is not null then 'used'
              when c.expires_at < now() then 'expired'
              else 'ok' end
  from public.join_codes c
  join public.members m on m.id = c.member_id
  left join public.groups g on g.id = m.group_id
  where c.code_hash = p_code_hash
$$;

-- Use a join code: link the new login to the member, atomically and once.
create function public.redeem_join_code(p_code_hash text, p_auth_user uuid, p_username text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_code public.join_codes%rowtype;
begin
  select * into v_code from public.join_codes
   where code_hash = p_code_hash and purpose = 'join' for update;
  if not found or v_code.used_at is not null or v_code.expires_at < now() then
    raise exception 'Code not valid' using errcode = '22023';
  end if;
  update public.members
     set auth_user_id = p_auth_user, username = p_username, joined_at = now()
   where id = v_code.member_id and auth_user_id is null;
  if not found then
    raise exception 'Already joined' using errcode = '22023';
  end if;
  update public.join_codes set used_at = now() where id = v_code.id;
  insert into public.audit_log (actor_id, actor_name, action, detail)
  select id, display_name, 'joined', 'with a one-time code' from public.members where id = v_code.member_id;
  return v_code.member_id;
end $$;

-- Use a passcode reset code: returns the login to update.
create function public.redeem_reset_code(p_code_hash text, p_username text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_code public.join_codes%rowtype;
  v_auth uuid;
begin
  select * into v_code from public.join_codes
   where code_hash = p_code_hash and purpose = 'reset' for update;
  if not found or v_code.used_at is not null or v_code.expires_at < now() then
    raise exception 'Code not valid' using errcode = '22023';
  end if;
  select auth_user_id into v_auth from public.members
   where id = v_code.member_id and username = p_username;
  if v_auth is null then
    raise exception 'Code not valid' using errcode = '22023';
  end if;
  update public.join_codes set used_at = now() where id = v_code.id;
  insert into public.audit_log (actor_id, actor_name, action, detail)
  select id, display_name, 'passcode_reset', 'with a reset code' from public.members where id = v_code.member_id;
  return v_auth;
end $$;

-- Delete the signed-in member's data. Reports about them stay (safeguarding records).
create function public.delete_my_account() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_member public.members%rowtype;
begin
  select * into v_member from public.members where auth_user_id = auth.uid();
  if not found or v_member.role <> 'youth' then
    raise exception 'Only youth accounts can be deleted here' using errcode = '42501';
  end if;
  insert into public.audit_log (actor_id, actor_name, action, detail)
  values (null, v_member.display_name, 'account_deleted', 'and its data');
  delete from public.members where id = v_member.id;
  return v_member.auth_user_id;
end $$;

-- Nightly: archive requests after 30 days, delete posts and requests after 12 months.
-- Reports and the audit log are kept (retention to confirm with the safeguarding lead).
create function public.run_retention() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.prayer_requests
     set status = 'archived', status_changed_at = now()
   where status in ('active', 'answered') and created_at < now() - interval '30 days';
  delete from public.posts where created_at < now() - interval '12 months';
  delete from public.prayer_requests where created_at < now() - interval '12 months';
  delete from public.join_attempts where at < now() - interval '7 days';
end $$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.today_sydney(), public.my_member_id(), public.my_group_id(), public.is_leader(),
  public.consent_current(uuid),
  public.create_member_code(uuid, text, public.code_purpose),
  public.join_code_status(),
  public.add_member(text, text, uuid, public.age_band, date),
  public.decide_reports(public.report_target, uuid, public.report_decision, text[], text),
  public.delete_my_account()
  to authenticated;
revoke execute on function
  public.peek_code(text), public.redeem_join_code(text, uuid, text),
  public.redeem_reset_code(text, text), public.run_retention(), public.log_action(text, text)
  from authenticated;
grant execute on function
  public.peek_code(text), public.redeem_join_code(text, uuid, text),
  public.redeem_reset_code(text, text), public.run_retention()
  to service_role;

-- Schedule the nightly job once pg_cron is enabled in the Supabase dashboard
-- (3 am Sydney summer time = 16:00 UTC). Needed by 18 February 2027:
-- select cron.schedule('ignite-retention', '0 16 * * *', 'select public.run_retention()');
