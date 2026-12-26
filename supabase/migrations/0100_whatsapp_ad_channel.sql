-- 0100: "WhatsApp ad" as its own source on the owner page "Ad results", and
-- consultation bookings (/book) counted per source.
-- Still counts only: no visitor is identified. Needs 0098.
-- Idempotent: safe to re-run.

create or replace function public.log_marketing_event(p_event text, p_channel text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_event is null or p_event not in ('visit', 'whatsapp_click', 'sign_up', 'booking') then
    return;
  end if;
  if p_channel is null or p_channel not in ('google_ad', 'whatsapp_ad', 'other_ad', 'google', 'social', 'other', 'direct') then
    return;
  end if;
  insert into public.marketing_daily as m (day, channel, event, total)
  values ((now() at time zone 'Asia/Riyadh')::date, p_channel, p_event, 1)
  on conflict (day, channel, event)
  do update set total = m.total + 1 where m.total < 100000;
end; $$;

revoke all on function public.log_marketing_event(text, text) from public;
grant execute on function public.log_marketing_event(text, text) to anon, authenticated;

-- The WhatsApp ad link went live on 25 December and was counted under "other
-- ads" until now. Move those days once (skipped when the new row exists).
update public.marketing_daily
set channel = 'whatsapp_ad'
where channel = 'other_ad'
  and day between date '2026-12-25' and date '2026-12-27'
  and not exists (select 1 from public.marketing_daily where channel = 'whatsapp_ad');

-- Check: the WhatsApp ad row, by day.
select day, event, total from public.marketing_daily where channel = 'whatsapp_ad' order by day, event;
