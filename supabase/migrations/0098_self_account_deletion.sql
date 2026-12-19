-- 0098: people can delete their own account (required by the App Store and
-- Google Play). Used by the delete-my-account Edge Function.
--
-- Deleting the auth user removes the profile and, by cascade, everything tied
-- to it. The privacy policy ("مدة الاحتفاظ") says payment, request and service
-- delivery records are kept for at least two years after the last payment even
-- then, so they are copied here first. An account that never paid or requested
-- anything leaves nothing behind. Consent records (0073, 0074) already survive.
--
-- Nothing is purged automatically: retain_until is the earliest date the row
-- may be destroyed. Idempotent: safe to re-run.

create table if not exists public.deleted_account_records (
  user_id uuid primary key,              -- no FK: must survive the deletion
  role text,
  full_name text,
  email text,
  records jsonb not null,                -- { table name: [rows] }
  archived_at timestamptz not null default now(),
  retain_until date not null
);
alter table public.deleted_account_records enable row level security;

-- The verified owner may read; nobody writes through the API.
drop policy if exists deleted_account_records_select on public.deleted_account_records;
create policy deleted_account_records_select on public.deleted_account_records
  for select to authenticated using (public.is_verified_owner());
revoke all on public.deleted_account_records from anon, authenticated;
grant select on public.deleted_account_records to authenticated;
grant all on public.deleted_account_records to service_role;

-- Returns true when there was something to keep.
create or replace function public.archive_account_records(p_user uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  src record;
  found_rows jsonb;
  kept jsonb := '{}'::jsonb;
  has_dealings boolean := false;
begin
  for src in
    select * from (values
      -- dealings: money and service requests
      ('payments',             'student_id', true),
      ('student_invoices',     'user_id',    true),
      ('paylink_payments',     'user_id',    true),
      ('request_payouts',      'teacher_id', true),
      ('service_requests',     'user_id',    true),
      -- proof that what was bought was delivered
      ('enrollments',           'student_id', false),
      ('course_material_progress', 'student_id', false),
      ('session_attendance',    'student_id', false),
      ('group_session_signups', 'user_id',    false),
      ('certificate_issuances', 'student_id', false),
      ('service_messages',      'sender_id',  false)
    ) as t(tbl, col, dealing)
  loop
    execute format('select jsonb_agg(to_jsonb(kept_row)) from public.%I kept_row where kept_row.%I = $1', src.tbl, src.col)
      into found_rows using p_user;
    if found_rows is not null then
      kept := kept || jsonb_build_object(src.tbl, found_rows);
      has_dealings := has_dealings or src.dealing;
    end if;
  end loop;

  if not has_dealings then return false; end if;

  insert into public.deleted_account_records as d (user_id, role, full_name, email, records, retain_until)
  select p_user, p.role::text, p.name, u.email, kept, (now() + interval '2 years')::date
    from auth.users u left join public.profiles p on p.id = u.id
   where u.id = p_user
  on conflict (user_id) do update
    set role = excluded.role, full_name = excluded.full_name, email = excluded.email,
        records = excluded.records, archived_at = now(), retain_until = excluded.retain_until;
  return true;
end;
$$;
revoke all on function public.archive_account_records(uuid) from public, anon, authenticated;
grant execute on function public.archive_account_records(uuid) to service_role;
