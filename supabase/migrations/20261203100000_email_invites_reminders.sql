-- Phase 7: emails (sent through Resend by two Edge Functions).
--
-- 1. Email invites: create_email_invite() makes a single-use, 7-day invite for one address.
--    The signup allowlist also lets in anyone with an open email invite.
-- 2. An email outbox for the send-emails worker:
--    * bill_due      2 days before a bill is due, to everyone who hasn't sent or paid
--    * chore_due     the morning a chore is due, to the person doing it
--    * bill_reminder when the payer taps Remind (the in-app notification also gets an email)
--    Each email is sent at most once (reminders_sent), only after 8 am in the household's time
--    zone, and only to people whose Notifications and Bill/Chore reminders settings are on.
-- 3. One-click unsubscribe from the link in every email.
-- 4. pg_cron runs the worker every 5 minutes, and a new Remind wakes it right away.

create extension if not exists pg_net;

-- ===========================================================================
-- 1. Email invites
-- ===========================================================================

-- Invite one email address to my household. Returns the token plus names for the email.
-- Any member may invite. At most 20 email invites per household per day (Resend's free plan
-- sends 100 a day in total). Inviting the same address again replaces the old invite.
create function public.create_email_invite(p_email text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  addr text := lower(btrim(coalesce(p_email, '')));
  h uuid;
  t text;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select household_id into h from public.household_members where user_id = uid;
  if h is null then raise exception 'not_member'; end if;
  if addr !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(addr) > 254 then raise exception 'bad_email'; end if;
  if exists (
    select 1 from public.household_members m join auth.users u on u.id = m.user_id
     where m.household_id = h and lower(u.email) = addr
  ) then
    raise exception 'already_member';
  end if;
  if (select count(*) from public.invites
       where household_id = h and kind = 'email' and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too_many_invites';
  end if;

  update public.invites set revoked_at = now()
   where household_id = h and kind = 'email' and email = addr and revoked_at is null;

  loop
    t := public.generate_invite_token();
    begin
      insert into public.invites (household_id, token, kind, email, created_by, expires_at, max_uses)
      values (h, t, 'email', addr, uid, now() + interval '7 days', 1);
      exit;
    exception when unique_violation then
      -- token clash: try again
    end;
  end loop;

  return jsonb_build_object(
    'token', t,
    'household_name', (select name from public.households where id = h),
    'inviter_name', coalesce((select display_name from public.profiles where id = uid), 'A housemate')
  );
end $$;

revoke execute on function public.create_email_invite(text) from public, anon;
grant  execute on function public.create_email_invite(text) to authenticated;

-- Is there an open email invite for this address? (Used by the signup hook.)
create function public.email_has_invite(p_email text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.invites i
     where i.kind = 'email' and i.email = lower(btrim(p_email)) and public.invite_status(i) = 'ok'
  );
$$;

revoke execute on function public.email_has_invite(text) from public, anon, authenticated;
grant  execute on function public.email_has_invite(text) to supabase_auth_admin;

-- Signups: the allowlist, or anyone a housemate invited by email
create or replace function public.hook_before_user_created(event jsonb) returns jsonb
language plpgsql stable set search_path = ''
as $$
declare
  signup_email text := lower(btrim(coalesce(event -> 'user' ->> 'email', '')));
begin
  if signup_email <> '' and (
    exists (select 1 from public.allowed_signups where email = signup_email)
    or public.email_has_invite(signup_email)
  ) then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'This demo is invite-only.'
    )
  );
end $$;

-- ===========================================================================
-- 2. Email outbox
-- ===========================================================================

-- reminders_sent records every reminder email so none goes out twice
alter table public.reminders_sent drop constraint reminders_sent_kind_check;
alter table public.reminders_sent add constraint reminders_sent_kind_check
  check (kind in ('bill_due', 'chore_due', 'bill_reminder', 'invite'));
create unique index reminders_sent_once_idx on public.reminders_sent (kind, entity_id, user_id);

alter table public.reminders_sent enable row level security;
revoke all on table public.reminders_sent from anon, authenticated;

-- A private unsubscribe token per person (its own table so housemates can't read it)
create table public.email_tokens (
  user_id  uuid primary key references public.profiles (id) on delete cascade,
  token    uuid not null unique default gen_random_uuid()
);
alter table public.email_tokens enable row level security;
revoke all on table public.email_tokens from anon, authenticated;

insert into public.email_tokens (user_id) select id from public.profiles on conflict do nothing;

create function public.add_email_token() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.email_tokens (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

revoke execute on function public.add_email_token() from public, anon, authenticated;

create trigger profiles_email_token after insert on public.profiles
  for each row execute function public.add_email_token();

-- The worker's password, made inside the database (never in code). The cron job sends it;
-- the worker checks it with email_worker_ok().
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'email_worker_secret',
                           'Shared by pg_cron and the send-emails Edge Function');

create function public.email_worker_ok(p_secret text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(p_secret, '') <> '' and p_secret = (
    select decrypted_secret from vault.decrypted_secrets where name = 'email_worker_secret'
  );
$$;

-- Claim the emails that are due now. Claiming writes reminders_sent first, so two workers can't
-- send the same email; release_emails() undoes a claim if sending fails.
create function public.claim_due_emails(p_limit integer default 50) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  out jsonb;
begin
  -- Lock so overlapping runs wait instead of racing
  perform pg_advisory_xact_lock(hashtext('claim_due_emails'));

  with hh as (
    -- households where it's 8 am or later today
    select h.id, h.name, h.currency,
           (now() at time zone h.timezone)::date as today
      from public.households h
     where extract(hour from now() at time zone h.timezone) >= 8
  ),
  wanted as (
    -- 2 days before a bill is due: everyone in the bill who hasn't sent or paid
    select 'bill_due'::text as kind, b.id as entity_id, s.user_id, hh.id as household_id,
           jsonb_build_object(
             'bill', b.name, 'emoji', b.emoji, 'due_date', b.due_date,
             'amount_cents', case when s.user_id = b.payer_id then b.total_cents else s.amount_cents end,
             'is_payer', s.user_id = b.payer_id,
             'payer_name', (select display_name from public.profiles where id = b.payer_id),
             'currency', hh.currency, 'household', hh.name) as data,
           'bills' as topic
      from hh
      join public.bills b on b.household_id = hh.id and b.due_date = hh.today + 2
      join public.bill_shares s on s.bill_id = b.id and s.paid_at is null and s.sent_at is null
                               and (s.amount_cents > 0 or s.user_id = b.payer_id)
     union all
    -- the morning a chore is due: the person doing it
    select 'chore_due', c.id, c.assignee_id, hh.id,
           jsonb_build_object('chore', c.title, 'emoji', c.emoji, 'household', hh.name),
           'chores'
      from hh
      join public.chores c on c.household_id = hh.id and c.due_date = hh.today and c.done_at is null
     where c.assignee_id is not null
     union all
    -- the payer tapped Remind (any time of day, within a day of tapping)
    select 'bill_reminder', n.id, n.user_id, h.id,
           jsonb_build_object(
             'bill', b.name, 'emoji', b.emoji, 'due_date', b.due_date, 'amount_cents', s.amount_cents,
             'payer_name', (select display_name from public.profiles where id = n.from_user),
             'currency', h.currency, 'household', h.name),
           'bills'
      from public.notifications n
      join public.bills b on b.id = n.bill_id
      join public.households h on h.id = n.household_id
      join public.bill_shares s on s.bill_id = b.id and s.user_id = n.user_id
     where n.kind = 'bill_reminder' and n.created_at > now() - interval '1 day'
       and s.paid_at is null and s.sent_at is null
  ),
  eligible as (
    select w.*, u.email, p.display_name
      from wanted w
      join public.profiles p on p.id = w.user_id
      join auth.users u on u.id = w.user_id
     where p.notify_enabled
       and (case w.topic when 'bills' then p.notify_bills else p.notify_chores end)
       and u.email is not null
       -- still in the household
       and exists (select 1 from public.household_members m
                    where m.household_id = w.household_id and m.user_id = w.user_id)
       and not exists (
         select 1 from public.reminders_sent r
          where r.kind = w.kind and r.entity_id = w.entity_id and r.user_id = w.user_id
       )
     limit greatest(1, least(p_limit, 100))
  ),
  claimed as (
    insert into public.reminders_sent (kind, entity_id, user_id)
    select kind, entity_id, user_id from eligible
    on conflict do nothing
    returning id, kind, entity_id, user_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'kind', c.kind, 'to', e.email, 'name', e.display_name, 'data', e.data,
           'unsubscribe', (select t.token from public.email_tokens t where t.user_id = c.user_id))), '[]'::jsonb)
    into out
    from claimed c
    join eligible e on e.kind = c.kind and e.entity_id = c.entity_id and e.user_id = c.user_id;

  return out;
end $$;

-- Sending failed: let the next run try again
create function public.release_emails(p_ids uuid[]) returns void
language sql volatile security definer set search_path = ''
as $$
  delete from public.reminders_sent where id = any (p_ids);
$$;

revoke execute on function public.email_worker_ok(text)         from public, anon, authenticated;
revoke execute on function public.claim_due_emails(integer)     from public, anon, authenticated;
revoke execute on function public.release_emails(uuid[])        from public, anon, authenticated;
grant  execute on function public.email_worker_ok(text)         to service_role;
grant  execute on function public.claim_due_emails(integer)     to service_role;
grant  execute on function public.release_emails(uuid[])        to service_role;

-- Wake the worker (pg_net sends the request in the background)
create function public.kick_email_worker() returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://bikopbjihsowqrljimou.supabase.co/functions/v1/send-emails',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-worker-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'email_worker_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
end $$;

revoke execute on function public.kick_email_worker() from public, anon, authenticated;

-- Remind emails go out right away instead of waiting for the next 5-minute run
create function public.kick_email_worker_trigger() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.kick_email_worker();
  return null;
end $$;

revoke execute on function public.kick_email_worker_trigger() from public, anon, authenticated;

create trigger notifications_email after insert on public.notifications
  for each statement execute function public.kick_email_worker_trigger();

select cron.schedule('send-emails', '*/5 * * * *', 'select public.kick_email_worker()');

-- ===========================================================================
-- 3. Unsubscribe (the link in every email; no sign-in needed)
-- ===========================================================================
create function public.unsubscribe_email(p_token text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  who uuid;
begin
  if coalesce(p_token, '') !~ '^[0-9a-fA-F-]{36}$' then return false; end if;
  select user_id into who from public.email_tokens where token = p_token::uuid;
  if who is null then return false; end if;
  update public.profiles set notify_enabled = false where id = who;
  return true;
end $$;

revoke execute on function public.unsubscribe_email(text) from public;
grant  execute on function public.unsubscribe_email(text) to anon, authenticated;
