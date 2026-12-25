-- 0099: consultation booking ("احجز موعدًا", page /book).
--
-- Visitors see the open 30-minute times; a signed-in account books one. The
-- meeting itself is a private one-person workshop (group_sessions, 0062/0088),
-- so it uses the platform's existing video room, waiting room and call page:
-- any admin hosts it, and only the person who booked can enter.
--
-- Times (Riyadh): Sunday to Thursday, 8:30-11:30 and 14:30-15:00. To change
-- them, edit appointment_day_slots() below and re-run this file.
--
-- Alerts (booking, cancellation, one-hour reminder) go through the notify-owner
-- edge function, which must be redeployed with this migration.
-- Idempotent: safe to re-run. Needs 0062, 0068, 0072 and 0088.

alter table public.group_sessions add column if not exists is_appointment boolean not null default false;

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  starts_at timestamptz not null,
  duration_min int not null default 30,
  topic text not null check (char_length(topic) between 3 and 500),
  -- Copied at booking time, so the admin list needs no further lookups.
  client_name text not null,
  client_phone text,
  status text not null default 'booked' check (status in ('booked', 'cancelled')),
  session_id uuid references public.group_sessions(id) on delete set null,
  cancelled_at timestamptz,
  cancelled_by_client boolean,
  reminded_at timestamptz,
  created_at timestamptz not null default now()
);
-- The real guard against double booking: one live booking per start time.
create unique index if not exists appointments_one_per_slot on public.appointments(starts_at) where status = 'booked';
create index if not exists appointments_user_idx on public.appointments(user_id, starts_at);

alter table public.appointments enable row level security;
drop policy if exists appointments_select on public.appointments;
create policy appointments_select on public.appointments
  for select to authenticated
  using (user_id = auth.uid() or public.is_verified_owner());
-- Written only by the functions below.
revoke all on public.appointments from anon, authenticated;
grant select on public.appointments to authenticated;

-- Days the admin closes (holidays, travel).
create table if not exists public.appointment_closed_days (
  day date primary key,
  note text,
  created_at timestamptz not null default now()
);
alter table public.appointment_closed_days enable row level security;
drop policy if exists appointment_closed_days_owner on public.appointment_closed_days;
create policy appointment_closed_days_owner on public.appointment_closed_days
  for all to authenticated
  using (public.is_verified_owner()) with check (public.is_verified_owner());
revoke all on public.appointment_closed_days from anon, authenticated;
grant select, insert, update, delete on public.appointment_closed_days to authenticated;

-- Every start time of one day, before looking at bookings.
create or replace function public.appointment_day_slots(p_day date)
returns setof timestamptz language sql stable set search_path = public as $$
  select (p_day + s) at time zone 'Asia/Riyadh'
  from unnest(array['08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '14:30']::time[]) as s
  where extract(dow from p_day) between 0 and 4; -- Sunday = 0 ... Thursday = 4
$$;

-- Open start times for the next 30 days, at least 2 hours ahead. Returns times
-- only: nothing about who booked the others.
create or replace function public.appointment_open_slots()
returns setof timestamptz language sql stable security definer set search_path = public as $$
  select s.at
  from generate_series(0, 30) as n
  cross join lateral (select (now() at time zone 'Asia/Riyadh')::date + n as day) d
  cross join lateral public.appointment_day_slots(d.day) as s(at)
  where s.at >= now() + interval '2 hours'
    and not exists (select 1 from appointment_closed_days c where c.day = d.day)
    and not exists (select 1 from appointments a where a.starts_at = s.at and a.status = 'booked')
  order by s.at;
$$;
revoke all on function public.appointment_open_slots() from public;
grant execute on function public.appointment_open_slots() to anon, authenticated;

-- Book one time. Returns 'ok' | 'taken' | 'limit' | 'phone' | 'topic' | 'not_allowed'.
create or replace function public.book_appointment(p_starts_at timestamptz, p_topic text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_profile profiles%rowtype;
  v_phone text;
  v_topic text := btrim(coalesce(p_topic, ''));
  v_session uuid;
begin
  select * into v_profile from profiles where id = auth.uid();
  if not found or v_profile.suspended or v_profile.status <> 'active' then return 'not_allowed'; end if;
  if char_length(v_topic) not between 3 and 500 then return 'topic'; end if;

  select phone into v_phone from profile_contacts where user_id = v_profile.id;
  if v_phone is null and v_profile.role in ('student', 'teacher') then return 'phone'; end if;

  -- One request at a time per account, so parallel ones can't pass the limit.
  perform pg_advisory_xact_lock(hashtext('book_appointment'), hashtext(v_profile.id::text));
  if (select count(*) from appointments
      where user_id = v_profile.id and status = 'booked' and starts_at > now()) >= 2 then
    return 'limit';
  end if;
  if not exists (select 1 from appointment_open_slots() as s(at) where s.at = p_starts_at) then
    return 'taken';
  end if;

  begin
    insert into group_sessions (title, description, scheduled_at, duration_min, capacity, is_private, is_appointment)
    values ('استشارة: ' || v_profile.name, v_topic, p_starts_at, 30, 1, true, true)
    returning id into v_session;
    insert into group_session_signups (session_id, user_id) values (v_session, v_profile.id);
    insert into appointments (user_id, starts_at, topic, client_name, client_phone, session_id)
    values (v_profile.id, p_starts_at, v_topic, v_profile.name, v_phone, v_session);
  exception when unique_violation then
    return 'taken'; -- someone else won the same time; the room above is rolled back
  end;
  return 'ok';
end; $$;
revoke all on function public.book_appointment(timestamptz, text) from public, anon;
grant execute on function public.book_appointment(timestamptz, text) to authenticated;

-- Cancel an upcoming booking: the client their own, an admin any. The time
-- opens again and the video room closes. Returns whether anything changed.
create or replace function public.cancel_appointment(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_session uuid;
  v_admin boolean := public.is_verified_owner();
begin
  update appointments
  set status = 'cancelled', cancelled_at = now(), cancelled_by_client = not v_admin
  where id = p_id and status = 'booked' and (user_id = auth.uid() or v_admin)
    and starts_at + make_interval(mins => duration_min) > now()
  returning session_id into v_session;
  if not found then return false; end if;
  update group_sessions set status = 'cancelled' where id = v_session;
  return true;
end; $$;
revoke all on function public.cancel_appointment(uuid) from public, anon;
grant execute on function public.cancel_appointment(uuid) to authenticated;

-- ── Alerts (notify_owner_alert comes from 0068) ──────────────────────────────
drop trigger if exists trg_alert_appointment on public.appointments;
create trigger trg_alert_appointment after insert on public.appointments
  for each row execute function public.notify_owner_alert('appointment');
drop trigger if exists trg_alert_appointment_client on public.appointments;
create trigger trg_alert_appointment_client after insert on public.appointments
  for each row execute function public.notify_owner_alert('appointment_confirmed');

drop trigger if exists trg_alert_appointment_cancel_owner on public.appointments;
create trigger trg_alert_appointment_cancel_owner after update on public.appointments
  for each row when (new.status = 'cancelled' and old.status = 'booked' and new.cancelled_by_client)
  execute function public.notify_owner_alert('appointment_cancelled_owner');
drop trigger if exists trg_alert_appointment_cancel_client on public.appointments;
create trigger trg_alert_appointment_cancel_client after update on public.appointments
  for each row when (new.status = 'cancelled' and old.status = 'booked' and not new.cancelled_by_client)
  execute function public.notify_owner_alert('appointment_cancelled_client');

drop trigger if exists trg_alert_appointment_remind_owner on public.appointments;
create trigger trg_alert_appointment_remind_owner after update on public.appointments
  for each row when (new.reminded_at is not null and old.reminded_at is null)
  execute function public.notify_owner_alert('appointment_reminder_owner');
drop trigger if exists trg_alert_appointment_remind_client on public.appointments;
create trigger trg_alert_appointment_remind_client after update on public.appointments
  for each row when (new.reminded_at is not null and old.reminded_at is null)
  execute function public.notify_owner_alert('appointment_reminder_client');

-- Every 5 minutes: remind both sides once, an hour before the meeting.
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'appointment-reminders';
select cron.schedule(
  'appointment-reminders',
  '*/5 * * * *',
  $$
  update public.appointments set reminded_at = now()
  where status = 'booked' and reminded_at is null
    and starts_at > now() and starts_at <= now() + interval '1 hour';
  $$
);

-- Check: expect 1, 1, 1 and a number of open times above 0.
select 'appointments' as object, count(*) from information_schema.tables where table_schema = 'public' and table_name = 'appointments'
union all select 'book_appointment', count(*) from pg_proc where proname = 'book_appointment'
union all select 'appointment-reminders job', count(*) from cron.job where jobname = 'appointment-reminders'
union all select 'open times', count(*) from public.appointment_open_slots();
