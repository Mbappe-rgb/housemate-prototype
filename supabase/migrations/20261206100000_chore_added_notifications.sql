-- New chores notify the whole household, like new bills do.
-- The person doing it still gets "chore_assigned"; everyone else (except whoever added it) gets
-- "chore_added", which names who it's for. The next copy of a repeating chore still isn't news.

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'bill_reminder', 'bill_due', 'chore_due',
  'share_sent', 'share_paid', 'provider_paid', 'bill_added',
  'chore_added', 'chore_assigned', 'chore_done', 'member_joined', 'member_left'
));

create or replace function public.notify_chore_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  info jsonb := jsonb_build_object(
    'title', new.title, 'emoji', new.emoji, 'due_date', new.due_date,
    'assignee_name', (select display_name from public.profiles where id = new.assignee_id));
begin
  if tg_op = 'INSERT' then
    if new.previous_id is null then
      actor := coalesce(actor, new.created_by);
      if new.assignee_id is not null then
        perform public.notify(new.household_id, array[new.assignee_id], actor, 'chore_assigned', null, new.id, info);
      end if;
      perform public.notify(new.household_id,
        array(select u from unnest(public.member_ids(new.household_id)) u where u is distinct from new.assignee_id),
        actor, 'chore_added', null, new.id, info);
    end if;
  elsif old.done_at is null and new.done_at is not null then
    perform public.notify(new.household_id, public.member_ids(new.household_id), coalesce(new.done_by, actor),
      'chore_done', null, new.id, info);
  elsif new.assignee_id is distinct from old.assignee_id and new.assignee_id is not null and new.done_at is null then
    perform public.notify(new.household_id, array[new.assignee_id], actor, 'chore_assigned', null, new.id, info);
  end if;
  return null;
end $$;
