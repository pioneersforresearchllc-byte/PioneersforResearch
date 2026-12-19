-- 0095: Institution transfer receipts, article review, trainer payout accounts.
--
-- 1) Institutions paying a consultation by bank transfer were told to "send
--    the receipt" with no way to do it. They can now upload it (into their own
--    folder of the existing payment-receipts bucket) and the admin sees it
--    next to "confirm transfer received".
-- 2) Trainer articles went live on the public site the moment they were
--    saved. New and edited trainer articles now wait for admin approval;
--    existing and seeded articles stay published.
-- 3) Trainers had earnings but nowhere to give their bank account. Each
--    trainer keeps one payout account, readable only by them and the admin.
--
-- Idempotent: safe to re-run. Run AFTER 0034, 0063, 0065 and 0077.

-- 1. Institution consultation receipts ----------------------------------------
alter table public.institution_consultations add column if not exists receipt_path text;
alter table public.institution_consultations add column if not exists receipt_submitted_at timestamptz;

-- Institutions cannot update consultations directly (admin-only writes), so
-- the receipt goes through this narrow function.
create or replace function public.submit_consultation_receipt(p_consultation uuid, p_path text)
returns void language plpgsql security definer set search_path = public as $$
begin
  -- The file must sit in the caller's own folder of payment-receipts.
  if auth.uid() is null or split_part(p_path, '/', 1) <> auth.uid()::text then
    raise exception 'invalid receipt path';
  end if;
  update institution_consultations
    set receipt_path = p_path, receipt_submitted_at = now()
  where id = p_consultation
    and institution_id = public.current_institution_id()
    and status = 'awaiting_payment';
  if not found then raise exception 'consultation not payable'; end if;
end; $$;
grant execute on function public.submit_consultation_receipt(uuid, text) to authenticated;

-- 2. Article review --------------------------------------------------------------
alter table public.articles add column if not exists status text not null default 'published';
alter table public.articles add column if not exists review_note text;
do $$ begin
  alter table public.articles add constraint articles_status_check
    check (status in ('pending', 'published', 'rejected'));
exception when duplicate_object then null;
end $$;

-- Visitors and students see published articles only; authors see their own
-- drafts; the admin sees everything.
drop policy if exists articles_select_public on public.articles;
create policy articles_select_public on public.articles
  for select to anon, authenticated
  using (status = 'published' or author_id = auth.uid() or public.is_verified_owner());

-- New trainer articles start pending (seeds run without a user stay published).
create or replace function public.guard_article_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_verified_owner() then
    new.likes_count := 0;
    new.status := 'pending';
    new.review_note := null;
  end if;
  return new;
end; $$;

-- Authors cannot approve themselves, and an edit to the text or image of an
-- article sends it back for review. Other updates (likes, translations) leave
-- the status alone.
create or replace function public.guard_article_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_verified_owner() then
    new.status := old.status;
    new.review_note := old.review_note;
    if new.title is distinct from old.title
       or new.content is distinct from old.content
       or new.image_url is distinct from old.image_url then
      new.status := 'pending';
      new.review_note := null;
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists trg_guard_article_update on public.articles;
create trigger trg_guard_article_update
  before update on public.articles
  for each row execute function public.guard_article_update();

-- 3. Trainer payout accounts -----------------------------------------------------
create table if not exists public.trainer_payout_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  account_holder text not null,
  bank_name text not null,
  iban text not null check (iban ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$'),
  updated_at timestamptz not null default now()
);
alter table public.trainer_payout_accounts enable row level security;

drop policy if exists trainer_payout_accounts_select on public.trainer_payout_accounts;
create policy trainer_payout_accounts_select on public.trainer_payout_accounts
  for select to authenticated
  using (user_id = auth.uid() or public.is_verified_owner());

drop policy if exists trainer_payout_accounts_insert on public.trainer_payout_accounts;
create policy trainer_payout_accounts_insert on public.trainer_payout_accounts
  for insert to authenticated
  with check (user_id = auth.uid() and public.current_role() = 'teacher');

drop policy if exists trainer_payout_accounts_update on public.trainer_payout_accounts;
create policy trainer_payout_accounts_update on public.trainer_payout_accounts
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update on public.trainer_payout_accounts to authenticated;
