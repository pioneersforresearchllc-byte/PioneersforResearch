-- 0094: Unread counts for the service-request chat.
--
-- The client and the assigned trainer had no way to see that the other side
-- had written in a request's chat, short of opening it or catching a push
-- notification. This keeps, per request and per person, when they last read
-- the thread, and exposes the unread count to the dashboards (menu badges,
-- request cards, the trainer's "next step").
--
-- 1) service_chat_reads - (request_id, user_id, last_read_at). Each person
--    sees and writes only their own rows, on requests they can access.
-- 2) mark_service_chat_read(request) - stamps "read up to now" with the
--    server clock (a client clock could hide or repeat messages).
-- 3) my_service_chat_unread() - unread messages from others, per request,
--    for the caller as the request's client or its assigned trainer.
-- 4) Existing threads are marked read once, so nobody wakes up to a badge
--    counting every old message.
--
-- Idempotent: safe to re-run. Run AFTER 0053 (service_messages).

-- 1. Read markers ------------------------------------------------------------
create table if not exists public.service_chat_reads (
  request_id uuid not null references public.service_requests(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (request_id, user_id)
);
alter table public.service_chat_reads enable row level security;

drop policy if exists service_chat_reads_select on public.service_chat_reads;
create policy service_chat_reads_select on public.service_chat_reads
  for select to authenticated using (user_id = auth.uid());

drop policy if exists service_chat_reads_insert on public.service_chat_reads;
create policy service_chat_reads_insert on public.service_chat_reads
  for insert to authenticated
  with check (user_id = auth.uid() and public.can_access_request(request_id));

drop policy if exists service_chat_reads_update on public.service_chat_reads;
create policy service_chat_reads_update on public.service_chat_reads
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.can_access_request(request_id));

grant select, insert, update on public.service_chat_reads to authenticated;

-- 2. Mark a thread read -------------------------------------------------------
-- security invoker: the policies above decide whether the caller may write.
create or replace function public.mark_service_chat_read(p_request uuid)
returns void language sql volatile security invoker set search_path = public as $$
  insert into service_chat_reads (request_id, user_id, last_read_at)
  values (p_request, auth.uid(), now())
  on conflict (request_id, user_id) do update set last_read_at = excluded.last_read_at;
$$;
grant execute on function public.mark_service_chat_read(uuid) to authenticated;

-- 3. Unread counts for the caller ----------------------------------------------
-- Only threads where the caller is the client or the assigned trainer: the
-- admin can open every request, and counting all of those would be noise.
-- security invoker: service_messages' own RLS still applies.
-- as_trainer tells the trainer's own requests (as a client) from the ones they
-- work on, so each lands on the right menu badge.
drop function if exists public.my_service_chat_unread();
create function public.my_service_chat_unread()
returns table (request_id uuid, unread integer, as_trainer boolean)
language sql stable security invoker set search_path = public as $$
  select m.request_id, count(*)::integer, coalesce(r.assigned_teacher_id = auth.uid(), false)
  from service_messages m
  join service_requests r on r.id = m.request_id
  left join service_chat_reads cr on cr.request_id = m.request_id and cr.user_id = auth.uid()
  where (r.user_id = auth.uid() or r.assigned_teacher_id = auth.uid())
    and m.sender_id <> auth.uid()
    and (cr.last_read_at is null or m.created_at > cr.last_read_at)
  group by m.request_id, r.assigned_teacher_id;
$$;
grant execute on function public.my_service_chat_unread() to authenticated;

-- 4. Start existing threads as read -------------------------------------------
insert into public.service_chat_reads (request_id, user_id, last_read_at)
select r.id, r.user_id, now() from public.service_requests r where r.user_id is not null
on conflict (request_id, user_id) do nothing;

insert into public.service_chat_reads (request_id, user_id, last_read_at)
select r.id, r.assigned_teacher_id, now() from public.service_requests r where r.assigned_teacher_id is not null
on conflict (request_id, user_id) do nothing;
