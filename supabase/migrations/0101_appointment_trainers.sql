-- 0101: hand consultations (0099) to trainers.
--
-- Each booking can be assigned to a trainer, who then hosts the video room and
-- sees the booking in "My schedule". New bookings go to the default trainer
-- automatically; an admin can move any upcoming booking to someone else, take
-- it back, or change the default. Admins can still host every meeting.
--
-- Trainers never see the client's phone number: they read their bookings
-- through my_assigned_appointments(), not from the table.
--
-- Deploy the notify-owner edge function BEFORE running this file, so the
-- trainer is alerted about the upcoming bookings handed over here.
-- Needs 0079 and 0099. Idempotent: safe to re-run; a re-run keeps the default trainer chosen since.

alter table public.appointments add column if not exists assigned_to uuid references public.profiles(id) on delete set null;
alter table public.appointments add column if not exists assigned_at timestamptz;
create index if not exists appointments_assigned_idx on public.appointments(assigned_to, starts_at);

-- One row: who receives new bookings (null = nobody, the admins keep them).
create table if not exists public.appointment_settings (
  id boolean primary key default true check (id),
  default_trainer uuid references public.profiles(id) on delete set null
);
alter table public.appointment_settings enable row level security;
drop policy if exists appointment_settings_select on public.appointment_settings;
create policy appointment_settings_select on public.appointment_settings
  for select to authenticated using (public.is_verified_owner());
revoke all on public.appointment_settings from anon, authenticated;
grant select on public.appointment_settings to authenticated;

-- As with service requests (0079), a trainer needs the signed agreement first.
create or replace function public.can_take_appointments(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = p_user and role = 'teacher' and status = 'active' and not suspended)
    and public.consultant_signed(p_user);
$$;
revoke all on function public.can_take_appointments(uuid) from public, anon, authenticated;

-- Keeps the assignment and the room's host in step, whoever changes it.
create or replace function public.appointment_assignment()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.assigned_to is null then
      select s.default_trainer into new.assigned_to
      from appointment_settings s
      where s.default_trainer <> new.user_id and public.can_take_appointments(s.default_trainer);
    end if;
  elsif new.assigned_to is not distinct from old.assigned_to then
    return new;
  end if;
  new.assigned_at := case when new.assigned_to is null then null else now() end;
  update group_sessions set host_id = new.assigned_to where id = new.session_id;
  return new;
end; $$;
drop trigger if exists trg_appointment_assignment on public.appointments;
create trigger trg_appointment_assignment before insert or update of assigned_to on public.appointments
  for each row execute function public.appointment_assignment();

-- Admin: move an upcoming booking to a trainer (null = back to the admins).
create or replace function public.assign_appointment(p_id uuid, p_trainer uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_verified_owner() then raise exception 'not allowed'; end if;
  if p_trainer is not null and not public.can_take_appointments(p_trainer) then return false; end if;
  update appointments set assigned_to = p_trainer
  where id = p_id and status = 'booked' and user_id is distinct from p_trainer
    and starts_at + make_interval(mins => duration_min) > now();
  return found;
end; $$;
revoke all on function public.assign_appointment(uuid, uuid) from public, anon;
grant execute on function public.assign_appointment(uuid, uuid) to authenticated;

-- Admin: who receives new bookings from now on (null = nobody).
create or replace function public.set_default_appointment_trainer(p_trainer uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_verified_owner() then raise exception 'not allowed'; end if;
  if p_trainer is not null and not public.can_take_appointments(p_trainer) then return false; end if;
  insert into appointment_settings (id, default_trainer) values (true, p_trainer)
  on conflict (id) do update set default_trainer = excluded.default_trainer;
  return true;
end; $$;
revoke all on function public.set_default_appointment_trainer(uuid) from public, anon;
grant execute on function public.set_default_appointment_trainer(uuid) to authenticated;

-- Trainer: the bookings handed to them that have not ended, without the phone.
create or replace function public.my_assigned_appointments()
returns table (id uuid, starts_at timestamptz, duration_min int, topic text, client_name text, status text, session_id uuid)
language sql stable security definer set search_path = public as $$
  select a.id, a.starts_at, a.duration_min, a.topic, a.client_name, a.status, a.session_id
  from appointments a
  where a.assigned_to = auth.uid() and a.status = 'booked'
    and a.starts_at + make_interval(mins => a.duration_min) > now()
  order by a.starts_at;
$$;
revoke all on function public.my_assigned_appointments() from public, anon;
grant execute on function public.my_assigned_appointments() to authenticated;

-- ── Trainer alerts ───────────────────────────────────────────────────────────
drop trigger if exists trg_alert_appointment_assigned on public.appointments;
create trigger trg_alert_appointment_assigned after insert on public.appointments
  for each row when (new.assigned_to is not null)
  execute function public.notify_owner_alert('appointment_assigned');
drop trigger if exists trg_alert_appointment_reassigned on public.appointments;
create trigger trg_alert_appointment_reassigned after update on public.appointments
  for each row when (new.assigned_to is not null and new.assigned_to is distinct from old.assigned_to)
  execute function public.notify_owner_alert('appointment_assigned');
drop trigger if exists trg_alert_appointment_cancel_trainer on public.appointments;
create trigger trg_alert_appointment_cancel_trainer after update on public.appointments
  for each row when (new.status = 'cancelled' and old.status = 'booked' and new.assigned_to is not null)
  execute function public.notify_owner_alert('appointment_cancelled_trainer');
drop trigger if exists trg_alert_appointment_remind_trainer on public.appointments;
create trigger trg_alert_appointment_remind_trainer after update on public.appointments
  for each row when (new.reminded_at is not null and old.reminded_at is null and new.assigned_to is not null)
  execute function public.notify_owner_alert('appointment_reminder_trainer');

-- First run only: set the default trainer and hand over the upcoming bookings.
do $$
declare v_trainer uuid;
begin
  if exists (select 1 from appointment_settings) then return; end if;
  select id into v_trainer from profiles where lower(username) = 'elfakkifakhralddin' and role = 'teacher' and status = 'active';
  if v_trainer is null then return; end if;
  insert into appointment_settings (default_trainer) values (v_trainer);
  -- Without the agreement, bookings stay with the admins until it is signed.
  if not public.can_take_appointments(v_trainer) then return; end if;
  update appointments set assigned_to = v_trainer
  where status = 'booked' and starts_at > now() and assigned_to is null and user_id <> v_trainer;
end $$;

-- Check: expect 1, 1, 1 (the agreement is signed) and 0 upcoming bookings left without a trainer.
select 'default trainer set' as object, count(*) from public.appointment_settings where default_trainer is not null
union all select 'default trainer can receive', count(*) from public.appointment_settings where public.can_take_appointments(default_trainer)
union all select 'assign_appointment', count(*) from pg_proc where proname = 'assign_appointment'
union all select 'upcoming without a trainer', count(*) from public.appointments where status = 'booked' and starts_at > now() and assigned_to is null;
