-- 0097: security fixes from the December 2026 review.
-- Each section names the finding it closes. Idempotent: safe to re-run.
-- Deploy together with the edge functions and site build of the same change
-- (the functions call otp_claim_attempt / guess_blocked / guess_record).

-- ── (1) National ID out of profiles ──────────────────────────────────────
-- Every signed-in account can read profiles, so national_id moves to its own
-- table that only the learner and the verified owner can see.
create table if not exists public.profile_private (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  national_id text check (national_id is null or national_id ~ '^[0-9]{10}$'),
  updated_at timestamptz not null default now()
);
alter table public.profile_private enable row level security;

drop policy if exists profile_private_select on public.profile_private;
create policy profile_private_select on public.profile_private
  for select to authenticated
  using (user_id = auth.uid() or public.is_verified_owner());
drop policy if exists profile_private_insert on public.profile_private;
create policy profile_private_insert on public.profile_private
  for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists profile_private_update on public.profile_private;
create policy profile_private_update on public.profile_private
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
revoke all on public.profile_private from anon;
grant select, insert, update on public.profile_private to authenticated;

-- Copy what is stored today, then empty the old column.
insert into public.profile_private (user_id, national_id)
select id, national_id from public.profiles where national_id is not null
on conflict (user_id) do update set national_id = excluded.national_id, updated_at = now();
update public.profiles set national_id = null where national_id is not null;

-- A page still running the previous site build writes profiles.national_id:
-- move such a write into profile_private so the number never lands in profiles.
-- (The column can be dropped once no old build is in use.)
create or replace function public.redirect_profile_national_id()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.national_id is not null then
    insert into profile_private (user_id, national_id)
    values (new.id, new.national_id)
    on conflict (user_id) do update set national_id = excluded.national_id, updated_at = now();
    new.national_id := null;
  end if;
  return new;
end; $$;
drop trigger if exists trg_redirect_profile_national_id on public.profiles;
create trigger trg_redirect_profile_national_id
  before update of national_id on public.profiles
  for each row execute function public.redirect_profile_national_id();

-- ── (2) and (6) Emailed codes: atomic guess counting ──────────────────────
-- Admin codes had no attempt limit; signup / reset codes counted attempts in a
-- separate read-then-write, so parallel requests could exceed it. This
-- function bumps `attempts` on the newest live code in the same statement that
-- checks the limit (5 per code) and returns the hash to compare against.
alter table public.admin_login_otps add column if not exists attempts int not null default 0;

create or replace function public.otp_claim_attempt(p_kind text, p_user uuid)
returns table (otp_id uuid, code_hash text, outcome text)
language plpgsql security definer set search_path = public as $$
declare
  v_table text;
  v_id uuid;
  v_hash text;
  v_live boolean;
begin
  v_table := case p_kind
    when 'admin' then 'admin_login_otps'
    when 'signup' then 'signup_otps'
    when 'reset' then 'password_reset_otps'
  end;
  if v_table is null then
    raise exception 'unknown otp kind %', p_kind;
  end if;

  execute format(
    'update %1$I set attempts = attempts + 1
      where id = (select id from %1$I
                   where user_id = $1 and consumed = false and expires_at > now()
                   order by created_at desc limit 1)
        and attempts < 5
      returning id, code_hash', v_table)
    into v_id, v_hash
    using p_user;

  if v_id is not null then
    return query select v_id, v_hash, 'ok'::text;
    return;
  end if;

  execute format(
    'select exists (select 1 from %1$I where user_id = $1 and consumed = false and expires_at > now())', v_table)
    into v_live
    using p_user;
  return query select null::uuid, null::text, (case when v_live then 'too_many' else 'expired' end)::text;
end; $$;
revoke execute on function public.otp_claim_attempt(text, uuid) from public, anon, authenticated;
grant execute on function public.otp_claim_attempt(text, uuid) to service_role;

-- ── Guessing limits for discount and course access codes ─────────────────
-- One row per wrong guess; the edge functions refuse further guesses once a
-- key (e.g. 'discount:<user id>') reaches the limit inside the window.
create table if not exists public.guess_attempts (
  id bigint generated always as identity primary key,
  key text not null,
  created_at timestamptz not null default now()
);
create index if not exists guess_attempts_key_idx on public.guess_attempts (key, created_at desc);
alter table public.guess_attempts enable row level security; -- no policies: service role only
revoke all on public.guess_attempts from anon, authenticated;

create or replace function public.guess_blocked(p_key text, p_max int, p_window_minutes int)
returns boolean language sql stable security definer set search_path = public as $$
  select count(*) >= p_max
  from guess_attempts
  where key = p_key and created_at > now() - make_interval(mins => p_window_minutes);
$$;

create or replace function public.guess_record(p_key text)
returns void language sql security definer set search_path = public as $$
  delete from guess_attempts where created_at < now() - interval '2 days';
  insert into guess_attempts (key) values (p_key);
$$;
revoke execute on function public.guess_blocked(text, int, int) from public, anon, authenticated;
revoke execute on function public.guess_record(text) from public, anon, authenticated;
grant execute on function public.guess_blocked(text, int, int) to service_role;
grant execute on function public.guess_record(text) to service_role;

-- ── (4) send_xapi_event: triggers only ───────────────────────────────────
-- Functions are executable by PUBLIC by default, so any visitor could call
-- this through the API and push made-up events to the NELC LRS. The xAPI
-- triggers run as the function owner and keep working.
revoke execute on function public.send_xapi_event(jsonb) from public, anon, authenticated;

-- ── (9) Service chat: a message stays in its own request ─────────────────
-- The update policy only checked the sender, so a sender could move their
-- message into another customer's request by changing request_id.
drop policy if exists service_messages_update on public.service_messages;
create policy service_messages_update on public.service_messages
  for update to authenticated
  using (sender_id = auth.uid())
  with check (sender_id = auth.uid() and public.can_access_request(request_id));

create or replace function public.lock_service_message_request()
returns trigger language plpgsql as $$
begin
  if new.request_id is distinct from old.request_id or new.sender_id is distinct from old.sender_id then
    raise exception 'a message cannot move to another request or sender';
  end if;
  return new;
end; $$;
drop trigger if exists trg_lock_service_message_request on public.service_messages;
create trigger trg_lock_service_message_request
  before update on public.service_messages
  for each row execute function public.lock_service_message_request();

-- ── (10) Article images: approved trainers only, own files only ──────────
-- Before: any account with role 'teacher' (including applicants not yet
-- approved) could upload, replace or delete any article image.
drop policy if exists article_images_write_teacher on storage.objects;
drop policy if exists article_images_insert on storage.objects;
create policy article_images_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'article-images'
    and ((public.current_role() = 'teacher' and public.current_status() = 'active') or public.is_verified_owner())
  );
drop policy if exists article_images_modify on storage.objects;
create policy article_images_modify on storage.objects
  for update to authenticated
  using (
    bucket_id = 'article-images'
    and ((owner_id = auth.uid()::text and public.current_role() = 'teacher' and public.current_status() = 'active')
         or public.is_verified_owner())
  )
  with check (
    bucket_id = 'article-images'
    and ((owner_id = auth.uid()::text and public.current_role() = 'teacher' and public.current_status() = 'active')
         or public.is_verified_owner())
  );
drop policy if exists article_images_delete on storage.objects;
create policy article_images_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'article-images'
    and ((owner_id = auth.uid()::text and public.current_role() = 'teacher' and public.current_status() = 'active')
         or public.is_verified_owner())
  );

-- ── (11) Certificates keep the name they were issued with ────────────────
-- Verification read the account's current name, so renaming the account
-- after issue changed the name shown on the official verification page.
alter table public.certificate_issuances add column if not exists student_name text;

update public.certificate_issuances ci
set student_name = coalesce(nullif(trim(p.certificate_name), ''), p.name)
from public.profiles p
where p.id = ci.student_id and ci.student_name is null;

create or replace function public.stamp_certificate_student_name()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    select coalesce(nullif(trim(certificate_name), ''), name) into new.student_name
    from profiles where id = new.student_id;
  else
    new.student_name := old.student_name; -- fixed at issue time
  end if;
  return new;
end; $$;
drop trigger if exists trg_stamp_certificate_student_name on public.certificate_issuances;
create trigger trg_stamp_certificate_student_name
  before insert or update on public.certificate_issuances
  for each row execute function public.stamp_certificate_student_name();

create or replace function public.verify_certificate(p_id uuid)
returns table (
  valid boolean,
  student_name text,
  course_title text,
  template_title text,
  cert_number text,
  issued_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select true,
         coalesce(ci.student_name, p.name),
         coalesce(c.title, ''),
         coalesce(t.title, ''),
         coalesce(ci.cert_number, ''),
         ci.issued_at
  from certificate_issuances ci
  join profiles p on p.id = ci.student_id
  left join courses c on c.id = ci.course_id
  left join certificate_templates t on t.id = ci.template_id
  where ci.id = p_id;
$$;
grant execute on function public.verify_certificate(uuid) to anon, authenticated;

-- ── (12) Ratings and evaluations: enrolled learners, valid values ────────
drop policy if exists course_ratings_update_self on public.course_ratings;
create policy course_ratings_update_self on public.course_ratings
  for update to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid() and public.is_enrolled(course_id));

drop policy if exists course_evaluations_insert on public.course_evaluations;
create policy course_evaluations_insert on public.course_evaluations
  for insert to authenticated
  with check (student_id = auth.uid() and public.is_enrolled(course_id));
drop policy if exists course_evaluations_update on public.course_evaluations;
create policy course_evaluations_update on public.course_evaluations
  for update to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid() and public.is_enrolled(course_id));

-- A non-numeric score made the CPD report's numeric cast fail for the whole
-- course. Ratings: numbers 0-5. Speakers: up to 20, knowledge/delivery 0-5.
create or replace function public.validate_course_evaluation()
returns trigger language plpgsql as $$
declare
  r record;
  sp jsonb;
begin
  if jsonb_typeof(new.ratings) is distinct from 'object' then
    raise exception 'ratings must be an object';
  end if;
  for r in select key, value from jsonb_each(new.ratings) loop
    continue when jsonb_typeof(r.value) = 'null';
    if jsonb_typeof(r.value) <> 'number' or (r.value)::text::numeric not between 0 and 5 or length(r.key) > 60 then
      raise exception 'invalid rating %', r.key;
    end if;
  end loop;

  if jsonb_typeof(new.speakers) is distinct from 'array' or jsonb_array_length(new.speakers) > 20 then
    raise exception 'speakers must be a list of at most 20';
  end if;
  for sp in select value from jsonb_array_elements(new.speakers) loop
    if jsonb_typeof(sp) <> 'object'
       or length(coalesce(sp->>'name', '')) > 200
       or length(coalesce(sp->>'comment', '')) > 2000
       or (jsonb_typeof(sp->'knowledge') not in ('number', 'null') and sp ? 'knowledge')
       or (jsonb_typeof(sp->'knowledge') = 'number' and (sp->>'knowledge')::numeric not between 0 and 5)
       or (jsonb_typeof(sp->'delivery') not in ('number', 'null') and sp ? 'delivery')
       or (jsonb_typeof(sp->'delivery') = 'number' and (sp->>'delivery')::numeric not between 0 and 5) then
      raise exception 'invalid speaker entry';
    end if;
  end loop;
  return new;
end; $$;
drop trigger if exists trg_validate_course_evaluation on public.course_evaluations;
create trigger trg_validate_course_evaluation
  before insert or update on public.course_evaluations
  for each row execute function public.validate_course_evaluation();

-- ── (15) Deliverables point only into their own request's folder ─────────
-- A teacher could register a deliverable whose path pointed at another
-- request's file and then open it through preview-deliverable.
create or replace function public.check_deliverable_path()
returns trigger language plpgsql as $$
begin
  if new.path is null or new.path not like new.request_id::text || '/final/%' or new.path like '%..%' then
    raise exception 'deliverable path must be inside its own request folder';
  end if;
  return new;
end; $$;
drop trigger if exists trg_check_deliverable_path on public.service_deliverables;
create trigger trg_check_deliverable_path
  before insert or update on public.service_deliverables
  for each row execute function public.check_deliverable_path();

-- Check: expect 1, 1, 1 and 5.
select 'profile_private' as object, count(*) from information_schema.tables where table_name = 'profile_private'
union all select 'guess_attempts', count(*) from information_schema.tables where table_name = 'guess_attempts'
union all select 'otp_claim_attempt', count(*) from pg_proc where proname = 'otp_claim_attempt'
union all select 'triggers', count(*) from pg_trigger
  where tgname in ('trg_redirect_profile_national_id', 'trg_lock_service_message_request',
    'trg_stamp_certificate_student_name', 'trg_validate_course_evaluation', 'trg_check_deliverable_path');
