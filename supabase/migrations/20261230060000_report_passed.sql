-- "Pass to another leader" is now remembered (30 Dec 2026).
--
-- Before, passing a report about a leader's own post only wrote the action log, so
-- after a reload the Reports screen didn't show it had been passed. Now the open
-- reports on the item record who passed them and when. The item stays open for
-- another leader to decide, and the author leader still can't decide it.

alter table public.reports
  add column passed_by uuid references public.members (id) on delete set null,
  add column passed_at timestamptz;

-- A new report always arrives un-passed, whatever the client sends
-- (same idea as report_fill_and_hide clearing the decision fields).
create function public.report_clear_passed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.passed_by := null;
  new.passed_at := null;
  return new;
end $$;
revoke execute on function public.report_clear_passed() from public, anon, authenticated;
create trigger report_clear_passed before insert on public.reports
  for each row execute function public.report_clear_passed();

-- Same as before, except 'passed' now records who passed it on the open reports.
create or replace function public.decide_reports(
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
    -- Stays open (decision is null) so another leader can decide it.
    update public.reports
       set passed_by = v_me, passed_at = now()
     where target_type = p_target_type and target_id = p_target_id and decision is null;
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

revoke execute on function
  public.decide_reports(public.report_target, uuid, public.report_decision, text[], text)
  from public, anon;
grant execute on function
  public.decide_reports(public.report_target, uuid, public.report_decision, text[], text)
  to authenticated;
