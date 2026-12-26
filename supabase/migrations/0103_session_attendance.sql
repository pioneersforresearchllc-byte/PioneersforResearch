-- 0103: who attended each class, workshop and consultation: student and trainer.
--
-- Entering through the site is recorded (the video room, or pressing the join
-- link of a lecture). Once a session is over, each side that never entered
-- shows as absent. An admin can correct anyone, a trainer their students.
--
-- "Absent" is only ever said about sessions that start after `since` below
-- (the midnight after this file first runs), because entries were not recorded
-- before it, and only when the site had a way in (a video room or a link).
-- Marks in session_attendance (0071, 0092) win over recorded entries for
-- course students; the CPD reports keep reading those marks alone.
-- Needs 0071, 0092, 0099 and 0101. Idempotent: safe to re-run.

create table if not exists public.attendance_tracking (
  id boolean primary key default true check (id),
  since timestamptz not null
);
insert into public.attendance_tracking (since)
values ((((now() at time zone 'Asia/Riyadh')::date + 1)::timestamp) at time zone 'Asia/Riyadh')
on conflict (id) do nothing;
alter table public.attendance_tracking enable row level security;
revoke all on public.attendance_tracking from anon, authenticated;

-- session_id is a course_sessions, service_sessions or group_sessions id.
create table if not exists public.session_entries (
  session_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  entered_at timestamptz,          -- the latest entry inside the session's window
  present boolean,                 -- a correction by hand; null = none
  marked_by uuid references public.profiles(id) on delete set null,
  primary key (session_id, user_id)
);
alter table public.session_entries enable row level security;
revoke all on public.session_entries from anon, authenticated; -- only through the functions below

-- Every session with a time, in one shape. closes_at: when attendance is final
-- (lectures: when self check-in closes; the others: when the join button does).
create or replace view public.attendance_sessions as
  select s.id, 'class'::text as kind, s.title, c.title as context,
         (s.session_date + s.session_time) at time zone 'Asia/Riyadh' as starts_at,
         ((s.session_date + s.session_time) at time zone 'Asia/Riyadh') + interval '4 hours' as closes_at,
         coalesce(btrim(s.link), '') <> '' as has_entry, s.created_at
  from public.course_sessions s join public.courses c on c.id = s.course_id
  union all
  select s.id, 'service', s.title, r.subject,
         (s.session_date + s.session_time) at time zone 'Asia/Riyadh',
         ((s.session_date + s.session_time) at time zone 'Asia/Riyadh') + interval '3 hours',
         s.is_video or coalesce(btrim(s.link), '') <> '', s.created_at
  from public.service_sessions s join public.service_requests r on r.id = s.request_id
  where s.session_date is not null and s.session_time is not null and r.status <> 'cancelled'
  union all
  select g.id, case when g.is_appointment then 'appointment' else 'workshop' end, g.title,
         case when g.is_appointment then g.description end,
         g.scheduled_at, g.scheduled_at + make_interval(mins => g.duration_min + 60), true, g.created_at
  from public.group_sessions g
  where g.status <> 'cancelled';
revoke all on public.attendance_sessions from anon, authenticated;

create or replace view public.attendance_people as
  select s.id as session_id, t.teacher_id as user_id, 'trainer'::text as side
  from public.course_sessions s join public.course_teachers t on t.course_id = s.course_id
  union all
  -- Someone who enrolled after the lecture did not miss it.
  select s.id, e.student_id, 'student'
  from public.course_sessions s join public.enrollments e on e.course_id = s.course_id
  where e.enrolled_at <= (s.session_date + s.session_time) at time zone 'Asia/Riyadh'
  union all
  select s.id, r.assigned_teacher_id, 'trainer'
  from public.service_sessions s join public.service_requests r on r.id = s.request_id
  where r.assigned_teacher_id is not null
  union all
  select s.id, r.user_id, 'student'
  from public.service_sessions s join public.service_requests r on r.id = s.request_id
  where r.user_id is not null
  union all
  select g.id, g.host_id, 'trainer' from public.group_sessions g where g.host_id is not null
  union all
  select u.session_id, u.user_id, 'student'
  from public.group_session_signups u join public.group_sessions g on g.id = u.session_id
  where u.user_id is distinct from g.host_id;
revoke all on public.attendance_people from anon, authenticated;

-- Called when someone enters. Ignored outside the session's window (from 30
-- minutes before the start) and for people who are not part of it.
create or replace function public.record_session_entry(p_session uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from attendance_sessions s
    where s.id = p_session and now() between s.starts_at - interval '30 minutes' and s.closes_at
  ) then return false; end if;
  if not exists (select 1 from attendance_people p where p.session_id = p_session and p.user_id = auth.uid())
     and not public.is_verified_owner() then return false; end if;
  insert into session_entries (session_id, user_id, entered_at) values (p_session, auth.uid(), now())
  on conflict (session_id, user_id) do update set entered_at = now();
  return true;
end; $$;
revoke all on function public.record_session_entry(uuid) from public, anon;
grant execute on function public.record_session_entry(uuid) to authenticated;

-- The attendance of the given sessions, or of those that started in the last
-- 60 days. Statuses: 'present', 'absent', or null (not over yet / not known).
-- A student gets the trainer's status and their own (`me`), never the others.
create or replace function public.session_attendance_report(p_ids uuid[] default null)
returns table (
  session_id uuid, kind text, title text, context text, starts_at timestamptz,
  trainer text, me text, students_present int, students_absent int, people jsonb
)
language plpgsql stable security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_owner boolean := coalesce(public.is_verified_owner(), false);
  v_since timestamptz := (select t.since from attendance_tracking t);
begin
  if v_me is null then return; end if;
  return query
  with ses as (
    select s.*,
           v_owner or exists (select 1 from attendance_people p where p.session_id = s.id and p.user_id = v_me and p.side = 'trainer') as staff,
           s.closes_at < now() and s.has_entry and s.starts_at >= v_since and s.created_at < s.starts_at as known
    from attendance_sessions s
    where (case when p_ids is null then s.starts_at between now() - interval '60 days' and now() else s.id = any(p_ids) end)
      and (v_owner or exists (select 1 from attendance_people p where p.session_id = s.id and p.user_id = v_me))
    order by s.starts_at desc
    limit 500
  ),
  ppl as (
    select p.session_id, p.user_id, p.side, pr.name,
           case
             when p.side = 'student' and a.present is not null then case when a.present then 'present' else 'absent' end
             when e.present is not null then case when e.present then 'present' else 'absent' end
             when e.entered_at between s.starts_at - interval '30 minutes' and s.closes_at then 'present'
             when p.side = 'student' and g.joined_at between s.starts_at - interval '30 minutes' and s.closes_at then 'present'
             when s.known then 'absent'
           end as status
    from ses s
    join attendance_people p on p.session_id = s.id
    join profiles pr on pr.id = p.user_id
    left join session_entries e on e.session_id = s.id and e.user_id = p.user_id
    left join session_attendance a on a.session_id = s.id and a.student_id = p.user_id
    left join group_session_signups g on g.session_id = s.id and g.user_id = p.user_id
    union all
    -- No trainer assigned: the admins hold it, and any one of them counts.
    select s.id, null, 'trainer', null,
           case
             when bool_or(e.present) then 'present'
             when bool_or(e.present is null and e.entered_at between s.starts_at - interval '30 minutes' and s.closes_at) then 'present'
             when bool_or(not e.present) or s.known then 'absent'
           end
    from ses s
    left join (session_entries e join profiles o on o.id = e.user_id and o.role = 'owner') on e.session_id = s.id
    where not exists (select 1 from attendance_people p where p.session_id = s.id and p.side = 'trainer')
    group by s.id, s.starts_at, s.closes_at, s.known
  )
  select s.id, s.kind, s.title, s.context, s.starts_at,
         -- One trainer who came is enough when a course has several.
         case when bool_or(p.status = 'present') filter (where p.side = 'trainer') then 'present'
              when bool_and(coalesce(p.status, '') = 'absent') filter (where p.side = 'trainer') then 'absent' end,
         max(p.status) filter (where p.side = 'student' and p.user_id = v_me),
         case when s.staff then (count(*) filter (where p.side = 'student' and p.status = 'present'))::int end,
         case when s.staff then (count(*) filter (where p.side = 'student' and p.status = 'absent'))::int end,
         case when s.staff then jsonb_agg(jsonb_build_object('id', p.user_id, 'name', p.name, 'side', p.side, 'status', p.status)
                                          order by p.side desc, p.name) end
  from ses s join ppl p on p.session_id = s.id
  group by s.id, s.kind, s.title, s.context, s.starts_at, s.staff
  order by s.starts_at desc;
end; $$;
revoke all on function public.session_attendance_report(uuid[]) from public, anon;
grant execute on function public.session_attendance_report(uuid[]) to authenticated;

-- Correct one person by hand (null = back to what was recorded). Admin: anyone,
-- with a null person meaning the admins' side. Trainer: the students of their
-- own sessions, never themselves.
create or replace function public.correct_session_attendance(p_session uuid, p_user uuid, p_present boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_owner boolean := coalesce(public.is_verified_owner(), false);
  v_user uuid := coalesce(p_user, case when v_owner then auth.uid() end);
  v_side text;
  v_kind text;
begin
  select s.kind into v_kind from attendance_sessions s where s.id = p_session and s.starts_at <= now();
  if v_kind is null or v_user is null then return false; end if;
  select p.side into v_side from attendance_people p where p.session_id = p_session and p.user_id = v_user;
  if v_side is null and p_user is not null then return false; end if;
  if not v_owner and not (v_side = 'student' and exists (
    select 1 from attendance_people p where p.session_id = p_session and p.user_id = auth.uid() and p.side = 'trainer'
  )) then return false; end if;

  if v_kind = 'class' and v_side = 'student' then
    if p_present is null then
      delete from session_attendance where session_id = p_session and student_id = v_user;
    else
      insert into session_attendance (session_id, student_id, present, marked_by, marked_at, method)
      values (p_session, v_user, p_present, auth.uid(), now(), 'manual')
      on conflict (session_id, student_id) do update
        set present = excluded.present, marked_by = excluded.marked_by, marked_at = excluded.marked_at, method = 'manual';
    end if;
  else
    insert into session_entries (session_id, user_id, present, marked_by) values (p_session, v_user, p_present, auth.uid())
    on conflict (session_id, user_id) do update set present = excluded.present, marked_by = excluded.marked_by;
  end if;
  return true;
end; $$;
revoke all on function public.correct_session_attendance(uuid, uuid, boolean) from public, anon;
grant execute on function public.correct_session_attendance(uuid, uuid, boolean) to authenticated;

-- Check: expect 1, 3, 0 (no direct access), and the time absences start from.
select 'tracking' as object, count(*)::text as result from public.attendance_tracking
union all select 'functions', count(*)::text from pg_proc where proname in ('record_session_entry', 'session_attendance_report', 'correct_session_attendance')
union all select 'open to visitors', count(*)::text from information_schema.role_table_grants
  where table_schema = 'public' and grantee in ('anon', 'authenticated')
    and table_name in ('attendance_tracking', 'session_entries', 'attendance_sessions', 'attendance_people')
union all select 'absences from', (since at time zone 'Asia/Riyadh')::text from public.attendance_tracking;
