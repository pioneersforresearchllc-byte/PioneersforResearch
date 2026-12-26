-- 0102: times kept without an account booking (0099).
--
-- Two kinds, one table:
--  * "Continue without an account" on /book: choosing it keeps the time for 12
--    hours (never past the start), because the button can be pressed without a
--    message ever being sent. An admin confirms it once the WhatsApp message
--    arrives; otherwise the time opens again by itself.
--  * An admin keeps a time by hand. Confirmed from the start.
--
-- Anyone can press the public button, so pending ones are limited: one per
-- browser, 3 per day of the calendar and 10 in all. No visitor is identified.
-- Needs 0099. Idempotent: safe to re-run.

create table if not exists public.appointment_holds (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null unique,
  source text not null check (source in ('whatsapp', 'manual')),
  name text check (char_length(name) <= 120),
  phone text check (char_length(phone) <= 30),
  -- null = confirmed; otherwise the time opens again at this moment.
  expires_at timestamptz,
  -- Random value kept in the visitor's browser: a new choice replaces the old.
  visitor uuid,
  created_at timestamptz not null default now()
);
alter table public.appointment_holds enable row level security;
drop policy if exists appointment_holds_owner on public.appointment_holds;
create policy appointment_holds_owner on public.appointment_holds
  for all to authenticated
  using (public.is_verified_owner()) with check (public.is_verified_owner());
revoke all on public.appointment_holds from anon, authenticated;
grant select, insert, update, delete on public.appointment_holds to authenticated;

-- One time can't be both booked and kept. Both tables take the same lock per
-- start time, then look at each other. The error is the one book_appointment()
-- already answers with 'taken'.
create or replace function public.appointment_slot_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('appointment_slot'), hashtext(extract(epoch from new.starts_at)::text));
  if tg_table_name = 'appointments' then
    if exists (select 1 from appointment_holds h where h.starts_at = new.starts_at and (h.expires_at is null or h.expires_at > now())) then
      raise unique_violation using message = 'appointment time is kept';
    end if;
  else
    if exists (select 1 from appointments a where a.starts_at = new.starts_at and a.status = 'booked') then
      raise unique_violation using message = 'appointment time is booked';
    end if;
    delete from appointment_holds h where h.starts_at = new.starts_at and h.id <> new.id and h.expires_at <= now();
  end if;
  return new;
end; $$;
drop trigger if exists trg_appointment_slot_guard on public.appointments;
create trigger trg_appointment_slot_guard before insert on public.appointments
  for each row execute function public.appointment_slot_guard();
drop trigger if exists trg_appointment_hold_guard on public.appointment_holds;
create trigger trg_appointment_hold_guard before insert or update of starts_at, expires_at on public.appointment_holds
  for each row execute function public.appointment_slot_guard();

-- As in 0099, and without the times being kept.
create or replace function public.appointment_open_slots()
returns setof timestamptz language sql stable security definer set search_path = public as $$
  select s.at
  from generate_series(0, 30) as n
  cross join lateral (select (now() at time zone 'Asia/Riyadh')::date + n as day) d
  cross join lateral public.appointment_day_slots(d.day) as s(at)
  where s.at >= now() + interval '2 hours'
    and not exists (select 1 from appointment_closed_days c where c.day = d.day)
    and not exists (select 1 from appointments a where a.starts_at = s.at and a.status = 'booked')
    and not exists (select 1 from appointment_holds h where h.starts_at = s.at and (h.expires_at is null or h.expires_at > now()))
  order by s.at;
$$;
revoke all on function public.appointment_open_slots() from public;
grant execute on function public.appointment_open_slots() to anon, authenticated;

-- Visitor: keep one time for 12 hours. Returns 'ok' | 'taken' | 'full'.
create or replace function public.hold_appointment_slot(p_starts_at timestamptz, p_visitor uuid)
returns text language plpgsql security definer set search_path = public as $$
begin
  if p_visitor is null then return 'full'; end if;
  -- One at a time, so parallel requests can't pass the limits.
  perform pg_advisory_xact_lock(hashtext('hold_appointment_slot'));
  delete from appointment_holds where expires_at <= now();
  if exists (select 1 from appointment_holds where starts_at = p_starts_at and visitor = p_visitor and expires_at is not null) then
    return 'ok';
  end if;
  if not exists (select 1 from appointment_open_slots() as s(at) where s.at = p_starts_at) then
    return 'taken';
  end if;
  if (select count(*) from appointment_holds where expires_at is not null and visitor <> p_visitor) >= 10
    or (select count(*) from appointment_holds
        where expires_at is not null and visitor <> p_visitor
          and (starts_at at time zone 'Asia/Riyadh')::date = (p_starts_at at time zone 'Asia/Riyadh')::date) >= 3 then
    return 'full';
  end if;
  begin
    delete from appointment_holds where visitor = p_visitor and expires_at is not null;
    insert into appointment_holds (starts_at, source, expires_at, visitor)
    values (p_starts_at, 'whatsapp', least(now() + interval '12 hours', p_starts_at), p_visitor);
  exception when unique_violation then
    return 'taken'; -- booked a moment ago; the visitor's earlier time is kept
  end;
  return 'ok';
end; $$;
revoke all on function public.hold_appointment_slot(timestamptz, uuid) from public;
grant execute on function public.hold_appointment_slot(timestamptz, uuid) to anon, authenticated;

-- Check: expect 1, 1, 2 and a number of open times above 0.
select 'appointment_holds' as object, count(*) from information_schema.tables where table_schema = 'public' and table_name = 'appointment_holds'
union all select 'hold_appointment_slot', count(*) from pg_proc where proname = 'hold_appointment_slot'
union all select 'slot guards', count(*) from pg_trigger where tgname in ('trg_appointment_slot_guard', 'trg_appointment_hold_guard')
union all select 'open times', count(*) from public.appointment_open_slots();
