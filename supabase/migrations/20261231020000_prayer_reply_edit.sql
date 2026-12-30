-- Leaders can edit and delete their own prayer replies (31 Dec 2026).
--
-- Safeguarding: what a young person saw is never lost. Before a reply changes, its
-- previous text goes into the action log; when a reply is deleted, its text goes there
-- too. Replies removed because the whole request was removed (a report decision, the
-- 12-month clean-up or an account deletion) are not logged one by one: those paths
-- keep their own records, and the clean-up must not keep text it is meant to remove.

alter table public.prayer_replies add column edited_at timestamptz;

-- Only the leader who wrote a reply can change or delete it.
-- (private.* are the same helpers the existing rules point at.)
create policy prayer_replies_update_own on public.prayer_replies for update to authenticated
  using (private.is_leader() and author_id = private.my_member_id())
  with check (private.is_leader() and author_id = private.my_member_id());
create policy prayer_replies_delete_own on public.prayer_replies for delete to authenticated
  using (private.is_leader() and author_id = private.my_member_id());

-- Only the text can be changed; edited_at is set by the trigger below.
grant update (body) on public.prayer_replies to authenticated;
grant delete on public.prayer_replies to authenticated;

-- Short quote of a reply for the action log (about 200 characters).
create function private.reply_quote(p_body text) returns text
language sql immutable set search_path = '' as $$
  select '"' || case when char_length(p_body) > 200 then left(p_body, 199) || '…' else p_body end || '"'
$$;
revoke execute on function private.reply_quote(text) from public, anon;

-- Whose request a reply sits on, as "on a request from Sam K.".
create function private.reply_context(p_prayer uuid) returns text
language sql stable security definer set search_path = '' as $$
  select 'on a request from ' || coalesce(
    (select m.display_name from public.prayer_requests r
       join public.members m on m.id = r.author_id
      where r.id = p_prayer),
    'a member')
$$;
revoke execute on function private.reply_context(uuid) from public, anon;

create function public.prayer_reply_edit_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.author_id is distinct from old.author_id
     or new.prayer_id is distinct from old.prayer_id
     or new.created_at is distinct from old.created_at then
    raise exception 'Only the text of a reply can be changed' using errcode = '42501';
  end if;
  if new.body is distinct from old.body then
    new.edited_at := now();
    insert into public.audit_log (actor_id, actor_name, action, detail)
    select m.id, m.display_name, 'prayer_reply_edited',
           private.reply_context(old.prayer_id) || ': ' || private.reply_quote(old.body)
    from (select 1) x left join public.members m on m.auth_user_id = auth.uid();
  else
    new.edited_at := old.edited_at;
  end if;
  return new;
end $$;
revoke execute on function public.prayer_reply_edit_guard() from public, anon, authenticated;

create trigger prayer_reply_edit_guard before update on public.prayer_replies
  for each row execute function public.prayer_reply_edit_guard();

create function public.prayer_reply_delete_log() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Deep inside another trigger means a cascade from the request or account being removed.
  if pg_trigger_depth() > 1 then
    return old;
  end if;
  insert into public.audit_log (actor_id, actor_name, action, detail)
  select m.id, m.display_name, 'prayer_reply_deleted',
         private.reply_context(old.prayer_id) || ': ' || private.reply_quote(old.body)
  from (select 1) x left join public.members m on m.auth_user_id = auth.uid();
  return old;
end $$;
revoke execute on function public.prayer_reply_delete_log() from public, anon, authenticated;

create trigger prayer_reply_delete_log before delete on public.prayer_replies
  for each row execute function public.prayer_reply_delete_log();
