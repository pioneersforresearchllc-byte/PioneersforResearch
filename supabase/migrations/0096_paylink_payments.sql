-- 0096: online card payments through Paylink (licensed by SAMA).
--
-- Flow: the paylink-checkout Edge Function prices the purchase on the server,
-- inserts a pending row here and asks Paylink for a payment page. When the
-- payer returns (or Paylink's webhook calls), the paylink-confirm function asks
-- Paylink directly for the invoice status and amount, and only then calls
-- paylink_settle() below. The browser is never trusted to say "paid".
--
-- Safe to run more than once.

create table if not exists public.paylink_payments (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('course', 'invoice', 'consultation')),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  invoice_id uuid references public.student_invoices(id) on delete set null,
  consultation_id uuid references public.institution_consultations(id) on delete set null,
  amount_cents int not null check (amount_cents >= 500),  -- Paylink minimum: SAR 5
  description text not null,
  transaction_no text unique,
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  payment_method text,           -- mada, visaMastercard, applepay, stcpay ... as Paylink reports it
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists paylink_payments_user_idx on public.paylink_payments(user_id, created_at desc);

alter table public.paylink_payments enable row level security;

-- Payers see their own attempts; the admin sees all. Nobody writes from the
-- browser: only the Edge Functions (service role) insert and update rows.
drop policy if exists paylink_payments_select on public.paylink_payments;
create policy paylink_payments_select on public.paylink_payments
  for select to authenticated
  using (user_id = auth.uid() or public.is_verified_owner());
grant select on public.paylink_payments to authenticated;

-- Institution invoices may now be paid through Paylink.
alter table public.institution_invoices drop constraint if exists institution_invoices_method_check;
alter table public.institution_invoices
  add constraint institution_invoices_method_check check (method in ('stripe', 'bank', 'paylink'));

-- Settles a verified payment exactly once and grants what was bought:
--   course       -> enrollment + a completed row in payments (finance)
--   invoice      -> invoice paid (its trigger advances the service request)
--                   + a mirror row in manual_payments (finance), like the
--                   admin's "mark paid"
--   consultation -> a paid institution invoice + consultation in progress
-- Returns false when the row was already settled (webhook and return page
-- can both arrive).
create or replace function public.paylink_settle(p_payment uuid, p_method text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  p paylink_payments%rowtype;
  v_name text;
  v_inst uuid;
begin
  update paylink_payments
     set status = 'paid', paid_at = now(), payment_method = p_method
   where id = p_payment and status = 'pending'
   returning * into p;
  if not found then return false; end if;

  select name into v_name from profiles where id = p.user_id;

  if p.kind = 'course' then
    insert into enrollments (course_id, student_id) values (p.course_id, p.user_id)
      on conflict do nothing;
    insert into payments (course_id, student_id, amount_cents, provider, provider_ref, status)
      values (p.course_id, p.user_id, p.amount_cents, 'paylink', p.transaction_no, 'completed');

  elsif p.kind = 'invoice' then
    update student_invoices set status = 'paid', paid_at = now()
     where id = p.invoice_id and status <> 'paid';
    if found then
      insert into manual_payments (kind, description, payer_name, amount_cents, method, paid_at, note)
      values ('other', p.description, v_name, p.amount_cents, 'card', current_date, 'invoice:' || p.invoice_id);
    end if;

  elsif p.kind = 'consultation' then
    select institution_id into v_inst from institution_consultations where id = p.consultation_id;
    insert into institution_invoices (institution_id, consultation_id, amount_cents, method, status)
      values (v_inst, p.consultation_id, p.amount_cents, 'paylink', 'paid');
    update institution_consultations set status = 'in_progress'
     where id = p.consultation_id and status = 'awaiting_payment';
  end if;

  return true;
end; $$;

-- Only the Edge Functions (service role) may settle a payment.
revoke all on function public.paylink_settle(uuid, text) from public, anon, authenticated;
grant execute on function public.paylink_settle(uuid, text) to service_role;
