-- 0098: daily marketing counters for the owner page "Ad results".
-- Counts only: day, channel, event, total. No visitor id, IP, name or browser
-- data is stored, so nobody can be identified from this table.
-- Idempotent: safe to re-run.

create table if not exists public.marketing_daily (
  day date not null,
  channel text not null,
  event text not null,
  total integer not null default 0,
  primary key (day, channel, event)
);

alter table public.marketing_daily enable row level security;

drop policy if exists marketing_daily_owner_read on public.marketing_daily;
create policy marketing_daily_owner_read on public.marketing_daily
  for select to authenticated
  using (public.is_verified_owner());

revoke insert, update, delete on public.marketing_daily from anon, authenticated;

-- Visitors add one through this function only. Unknown values are ignored, and
-- a row stops at 100000 a day so a script cannot grow it without limit.
create or replace function public.log_marketing_event(p_event text, p_channel text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_event is null or p_event not in ('visit', 'whatsapp_click', 'sign_up') then
    return;
  end if;
  if p_channel is null or p_channel not in ('google_ad', 'other_ad', 'google', 'social', 'other', 'direct') then
    return;
  end if;
  insert into public.marketing_daily as m (day, channel, event, total)
  values ((now() at time zone 'Asia/Riyadh')::date, p_channel, p_event, 1)
  on conflict (day, channel, event)
  do update set total = m.total + 1 where m.total < 100000;
end; $$;

revoke all on function public.log_marketing_event(text, text) from public;
grant execute on function public.log_marketing_event(text, text) to anon, authenticated;

-- Check: expect 1 and 1.
select 'marketing_daily' as object, count(*) from information_schema.tables
  where table_schema = 'public' and table_name = 'marketing_daily'
union all select 'log_marketing_event', count(*) from pg_proc where proname = 'log_marketing_event';
