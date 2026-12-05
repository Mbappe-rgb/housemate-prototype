-- Notifications for everything that happens in the household, shown only in the bell (not on Home).
--
-- Kinds, grouped by the Notifications page filters:
--   Activity:  share_sent      a housemate sent their share         -> the bill's payer
--              share_paid      the payer confirmed my payment       -> that housemate
--              provider_paid   the payer paid the service provider  -> everyone else in the bill
--              bill_added      a new bill                           -> everyone else in the household
--              chore_assigned  someone gave me a chore              -> the person doing it
--              chore_done      a chore was finished                 -> everyone else in the household
--              member_joined   someone joined                       -> everyone else
--              member_left     someone left or was removed          -> everyone who's still there
--   Reminders: bill_reminder   the payer tapped Remind (unchanged)
--              bill_due        2 days before a bill is due (same people and settings as the email)
--              chore_due       the morning a chore is due
--   Requests (join requests) come from join_requests, not this table.
--
-- Rows are made by triggers, so every way of doing something (any screen, any function) is covered.
-- The person who did it isn't notified. data holds names and amounts at the time, so old
-- notifications still read right after a bill is deleted or someone leaves.

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'bill_reminder', 'bill_due', 'chore_due',
  'share_sent', 'share_paid', 'provider_paid', 'bill_added',
  'chore_assigned', 'chore_done', 'member_joined', 'member_left'
));
alter table public.notifications add column chore_id uuid references public.chores (id) on delete cascade;
alter table public.notifications add column data jsonb not null default '{}'::jsonb;
-- A bill or chore that's deleted takes its activity with it via the foreign keys; keep the ones
-- about bills (bill_id) as they are.
create index notifications_chore_idx on public.notifications (chore_id, user_id);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);

-- Internal: add one notification per recipient. Skips the actor and anyone no longer in the household.
create function public.notify(p_household uuid, p_users uuid[], p_from uuid, p_kind text,
                              p_bill uuid, p_chore uuid, p_data jsonb) returns void
language sql volatile security definer set search_path = ''
as $$
  insert into public.notifications (household_id, user_id, from_user, kind, bill_id, chore_id, data)
  select p_household, u, p_from, p_kind, p_bill, p_chore, coalesce(p_data, '{}'::jsonb)
    from unnest(p_users) as u
   where u is not null
     and u is distinct from p_from
     and exists (select 1 from public.household_members m where m.household_id = p_household and m.user_id = u);
$$;

revoke execute on function public.notify(uuid, uuid[], uuid, text, uuid, uuid, jsonb) from public, anon, authenticated;

create function public.member_ids(p_household uuid) returns uuid[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(user_id), '{}') from public.household_members where household_id = p_household;
$$;

revoke execute on function public.member_ids(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Bills
-- ---------------------------------------------------------------------------
create function public.notify_share_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  bl public.bills;
  actor uuid := (select auth.uid());
  info jsonb;
begin
  select * into bl from public.bills where id = new.bill_id;
  if not found then return null; end if;
  info := jsonb_build_object('title', bl.name, 'emoji', bl.emoji, 'amount_cents', new.amount_cents);

  -- A housemate marked their share Sent
  if old.sent_at is null and new.sent_at is not null and new.paid_at is null and new.user_id <> bl.payer_id then
    perform public.notify(bl.household_id, array[bl.payer_id], new.user_id, 'share_sent', bl.id, null, info);
  end if;

  if old.paid_at is null and new.paid_at is not null then
    if new.user_id = bl.payer_id then
      -- The payer paid the service provider
      perform public.notify(bl.household_id,
        (select array_agg(s.user_id) from public.bill_shares s where s.bill_id = bl.id and s.user_id <> bl.payer_id),
        bl.payer_id, 'provider_paid', bl.id, null, info || jsonb_build_object('amount_cents', bl.total_cents));
    else
      -- The payer confirmed (or marked) a housemate's payment
      perform public.notify(bl.household_id, array[new.user_id], coalesce(actor, bl.payer_id), 'share_paid', bl.id, null, info);
    end if;
  end if;
  return null;
end $$;

revoke execute on function public.notify_share_change() from public, anon, authenticated;

create trigger bill_shares_notify after update of sent_at, paid_at on public.bill_shares
  for each row execute function public.notify_share_change();

create function public.notify_bill_added() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  -- Next month's copy of a monthly bill isn't news
  if new.series_id is not null and exists (select 1 from public.bills where series_id = new.series_id and id <> new.id) then
    return null;
  end if;
  perform public.notify(new.household_id, public.member_ids(new.household_id), coalesce(actor, new.created_by),
    'bill_added', new.id, null,
    jsonb_build_object('title', new.name, 'emoji', new.emoji, 'amount_cents', new.total_cents, 'due_date', new.due_date));
  return null;
end $$;

revoke execute on function public.notify_bill_added() from public, anon, authenticated;

create trigger bills_notify_added after insert on public.bills
  for each row execute function public.notify_bill_added();

-- ---------------------------------------------------------------------------
-- Chores
-- ---------------------------------------------------------------------------
create function public.notify_chore_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  info jsonb := jsonb_build_object('title', new.title, 'emoji', new.emoji, 'due_date', new.due_date);
begin
  if tg_op = 'INSERT' then
    -- The next one of a repeating chore isn't news
    if new.previous_id is null and new.assignee_id is not null then
      perform public.notify(new.household_id, array[new.assignee_id], coalesce(actor, new.created_by),
        'chore_assigned', null, new.id, info);
    end if;
  elsif old.done_at is null and new.done_at is not null then
    perform public.notify(new.household_id, public.member_ids(new.household_id), coalesce(new.done_by, actor),
      'chore_done', null, new.id, info);
  elsif new.assignee_id is distinct from old.assignee_id and new.assignee_id is not null and new.done_at is null then
    perform public.notify(new.household_id, array[new.assignee_id], actor, 'chore_assigned', null, new.id, info);
  end if;
  return null;
end $$;

revoke execute on function public.notify_chore_change() from public, anon, authenticated;

create trigger chores_notify after insert or update of done_at, assignee_id on public.chores
  for each row execute function public.notify_chore_change();

-- ---------------------------------------------------------------------------
-- Members
-- ---------------------------------------------------------------------------
create function public.notify_member_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  who uuid := case when tg_op = 'INSERT' then new.user_id else old.user_id end;
  h uuid := case when tg_op = 'INSERT' then new.household_id else old.household_id end;
  info jsonb := jsonb_build_object('name', coalesce((select display_name from public.profiles where id = who), 'A housemate'));
begin
  -- The household itself is being deleted: nobody to tell
  if not exists (select 1 from public.households where id = h) then return null; end if;
  perform public.notify(h, public.member_ids(h), who,
    case when tg_op = 'INSERT' then 'member_joined' else 'member_left' end, null, null, info);
  return null;
end $$;

revoke execute on function public.notify_member_change() from public, anon, authenticated;

create trigger household_members_notify after insert or delete on public.household_members
  for each row execute function public.notify_member_change();

-- ---------------------------------------------------------------------------
-- In-app due reminders (the emails come from claim_due_emails; these are the bell's copies)
-- ---------------------------------------------------------------------------
create function public.add_due_notifications() returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  n int := 0;
  k int;
begin
  with hh as (
    select h.id, (now() at time zone h.timezone)::date as today
      from public.households h
     where extract(hour from now() at time zone h.timezone) >= 8
  )
  insert into public.notifications (household_id, user_id, from_user, kind, bill_id, data)
  select hh.id, s.user_id, null, 'bill_due', b.id,
         jsonb_build_object('title', b.name, 'emoji', b.emoji, 'due_date', b.due_date, 'is_payer', s.user_id = b.payer_id,
                            'amount_cents', case when s.user_id = b.payer_id then b.total_cents else s.amount_cents end)
    from hh
    join public.bills b on b.household_id = hh.id and b.due_date = hh.today + 2
    join public.bill_shares s on s.bill_id = b.id and s.paid_at is null and s.sent_at is null
                             and (s.amount_cents > 0 or s.user_id = b.payer_id)
    join public.profiles p on p.id = s.user_id and p.notify_enabled and p.notify_bills
   where exists (select 1 from public.household_members m where m.household_id = hh.id and m.user_id = s.user_id)
     and not exists (select 1 from public.notifications x where x.kind = 'bill_due' and x.bill_id = b.id and x.user_id = s.user_id);
  get diagnostics k = row_count; n := n + k;

  with hh as (
    select h.id, (now() at time zone h.timezone)::date as today
      from public.households h
     where extract(hour from now() at time zone h.timezone) >= 8
  )
  insert into public.notifications (household_id, user_id, from_user, kind, chore_id, data)
  select hh.id, c.assignee_id, null, 'chore_due', c.id,
         jsonb_build_object('title', c.title, 'emoji', c.emoji, 'due_date', c.due_date)
    from hh
    join public.chores c on c.household_id = hh.id and c.due_date = hh.today and c.done_at is null
    join public.profiles p on p.id = c.assignee_id and p.notify_enabled and p.notify_chores
   where exists (select 1 from public.household_members m where m.household_id = hh.id and m.user_id = c.assignee_id)
     and not exists (select 1 from public.notifications x where x.kind = 'chore_due' and x.chore_id = c.id and x.user_id = c.assignee_id);
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;

revoke execute on function public.add_due_notifications() from public, anon, authenticated;

-- Runs with the email worker's 5-minute job
select cron.unschedule('send-emails');
select cron.schedule('send-emails', '*/5 * * * *', 'select public.add_due_notifications(); select public.kick_email_worker()');

-- ---------------------------------------------------------------------------
-- Only Remind wakes the email worker (activity notifications aren't emailed)
-- ---------------------------------------------------------------------------
drop trigger notifications_email on public.notifications;

create or replace function public.kick_email_worker_trigger() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from new_rows where kind = 'bill_reminder') then
    perform public.kick_email_worker();
  end if;
  return null;
end $$;

create trigger notifications_email after insert on public.notifications
  referencing new table as new_rows
  for each statement execute function public.kick_email_worker_trigger();

-- ---------------------------------------------------------------------------
-- Remind: once per person per bill per day, counting only earlier reminders
-- ---------------------------------------------------------------------------
create or replace function public.send_bill_reminder(p_bill uuid, p_user uuid default null) returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  bl public.bills;
  sent int := 0;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into bl from public.bills where id = p_bill;
  if not found or not public.is_member(bl.household_id) then raise exception 'not_found'; end if;
  if bl.payer_id is distinct from uid then raise exception 'not_payer'; end if;

  insert into public.notifications (household_id, user_id, from_user, kind, bill_id, data)
  select bl.household_id, s.user_id, uid, 'bill_reminder', p_bill,
         jsonb_build_object('title', bl.name, 'emoji', bl.emoji, 'amount_cents', s.amount_cents, 'due_date', bl.due_date)
    from public.bill_shares s
   where s.bill_id = p_bill
     and s.user_id <> uid
     and s.paid_at is null and s.sent_at is null
     and (p_user is null or s.user_id = p_user)
     and exists (select 1 from public.household_members m where m.household_id = bl.household_id and m.user_id = s.user_id)
     and not exists (
       select 1 from public.notifications n
        where n.kind = 'bill_reminder' and n.bill_id = p_bill and n.user_id = s.user_id
          and n.created_at > now() - interval '1 day'
     );
  get diagnostics sent = row_count;
  return sent;
end $$;

-- ---------------------------------------------------------------------------
-- Read one notification (tapping it); mark_notifications_read() still reads all
-- ---------------------------------------------------------------------------
create function public.mark_notification_read(p_id uuid) returns void
language sql volatile security definer set search_path = ''
as $$
  update public.notifications set read_at = now()
   where id = p_id and user_id = (select auth.uid()) and read_at is null;
$$;

revoke execute on function public.mark_notification_read(uuid) from public, anon;
grant  execute on function public.mark_notification_read(uuid) to authenticated;
