import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import { listDailyCounts, listLeads, type Lead, type LeadChannel, type MarketingEvent } from '@/lib/marketing'
import { LoadingState } from '@/components/LoadingState'
import { EmptyState, ErrorState } from '@/components/EmptyState'

const CHANNELS: { key: LeadChannel; ar: string; en: string }[] = [
  { key: 'google_ad', ar: 'إعلان جوجل', en: 'Google ad' },
  { key: 'whatsapp_ad', ar: 'إعلان واتساب', en: 'WhatsApp ad' },
  { key: 'google', ar: 'بحث جوجل (بدون إعلان)', en: 'Google search (not an ad)' },
  { key: 'other_ad', ar: 'إعلانات أخرى', en: 'Other ads' },
  { key: 'social', ar: 'وسائل التواصل', en: 'Social media' },
  { key: 'other', ar: 'مواقع أخرى', en: 'Other websites' },
  { key: 'direct', ar: 'دخول مباشر', en: 'Direct' },
  { key: 'unknown', ar: 'غير معروف', en: 'Unknown' },
]

const KIND: Record<Lead['kind'], { ar: string; en: string; to: string }> = {
  quote: { ar: 'طلب عرض سعر', en: 'Quote request', to: '/owner/contact' },
  message: { ar: 'رسالة', en: 'Message', to: '/owner/contact' },
  request: { ar: 'طلب خدمة', en: 'Service request', to: '/owner/service-requests' },
}

const riyadhDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' })

/**
 * Owner: what the Google ad brings, next to the other channels. Visits,
 * WhatsApp clicks and sign-ups come from the site's daily counters; quotes,
 * messages and service requests are the real records with their saved source.
 */
export function OwnerAdResultsPage() {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)
  const [days, setDays] = useState(30)
  const countsQ = useQuery({ queryKey: ['marketing-daily'], queryFn: listDailyCounts })
  const leadsQ = useQuery({ queryKey: ['marketing-leads'], queryFn: listLeads })

  if (countsQ.isLoading || leadsQ.isLoading) return <LoadingState />
  if (countsQ.isError || leadsQ.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void countsQ.refetch()
          void leadsQ.refetch()
        }}
      />
    )
  }

  const from = riyadhDay(new Date(Date.now() - (days - 1) * 864e5))
  const counts = (countsQ.data ?? []).filter((c) => c.day >= from)
  const leads = (leadsQ.data ?? []).filter((l) => riyadhDay(new Date(l.created_at)) >= from)
  const counted = countsQ.data !== null

  const events = (ch: LeadChannel, ev: MarketingEvent) => counts.filter((c) => c.channel === ch && c.event === ev).reduce((s, c) => s + c.total, 0)
  const row = (ch: LeadChannel) => ({
    visits: events(ch, 'visit'),
    whatsapp: events(ch, 'whatsapp_click'),
    messages: leads.filter((l) => l.channel === ch && l.kind !== 'request').length,
    requests: leads.filter((l) => l.channel === ch && l.kind === 'request').length,
    signups: events(ch, 'sign_up'),
    bookings: events(ch, 'booking'),
  })
  const n = (v: number) => v.toLocaleString(ar ? 'ar-SA' : 'en-US')
  const c = (v: number) => (counted ? n(v) : '—')

  const ad = row('google_ad')
  const adLeads = leads.filter((l) => l.channel === 'google_ad')
  const tiles = [
    { label: tx('زيارات من الإعلان', 'Visits from the ad'), value: c(ad.visits) },
    { label: tx('نقرات واتساب', 'WhatsApp clicks'), value: c(ad.whatsapp) },
    { label: tx('عروض أسعار ورسائل', 'Quotes & messages'), value: n(ad.messages) },
    { label: tx('طلبات خدمة', 'Service requests'), value: n(ad.requests) },
    { label: tx('حسابات جديدة', 'New accounts'), value: c(ad.signups) },
  ]

  return (
    <div>
      <div className="mb-1 font-heading text-xl font-bold text-navy">{tx('نتائج إعلان جوجل', 'Google ad results')}</div>
      <p className="mb-5 text-[13px] leading-6 text-muted">
        {tx(
          'ما فعله الزوار في الموقع بعد الضغط على الإعلان. أما تكلفة الإعلان وعدد مرات ظهوره فتجدها في ',
          'What visitors did on the site after clicking the ad. Cost and impressions are in ',
        )}
        <a href="https://ads.google.com/" target="_blank" rel="noreferrer" className="font-semibold text-navy">
          {tx('حساب إعلانات جوجل', 'your Google Ads account')}
        </a>
        .
      </p>

      {!counted && (
        <div className="mb-5 rounded-xl bg-gold/10 px-4 py-3 text-[13px] leading-6 text-navy">
          {tx('لبدء عدّ الزيارات ونقرات واتساب والحسابات الجديدة شغّل ملف قاعدة البيانات 0098.', 'Run database migration 0098 to start counting visits, WhatsApp clicks and new accounts.')}
        </div>
      )}

      <div data-seg="" className="mb-5 flex flex-wrap items-center gap-2">
        {[
          { d: 1, label: tx('اليوم', 'Today') },
          { d: 7, label: tx('آخر 7 أيام', 'Last 7 days') },
          { d: 30, label: tx('آخر 30 يومًا', 'Last 30 days') },
          { d: 90, label: tx('آخر 90 يومًا', 'Last 90 days') },
        ].map((p) => (
          <button
            key={p.d}
            type="button"
            onClick={() => setDays(p.d)}
            aria-pressed={days === p.d}
            className={`rounded-full px-4 py-1.5 text-[13px] font-semibold ${days === p.d ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-border'}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="mb-7 grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        {tiles.map((x) => (
          <div key={x.label} className="rounded-2xl border border-border bg-white p-4">
            <div className="mb-1 text-[12.5px] text-muted">{x.label}</div>
            <div className="font-heading text-[24px] font-bold text-navy">{x.value}</div>
          </div>
        ))}
      </div>

      <div className="mb-2 font-heading text-[15px] font-bold text-navy">{tx('من تواصل معك بعد الإعلان', 'Who contacted you after the ad')}</div>
      {adLeads.length === 0 ? (
        <div className="mb-7">
          <EmptyState title={tx('لا توجد طلبات من الإعلان في هذه الفترة', 'No requests from the ad in this period')} />
        </div>
      ) : (
        <div className="mb-7 overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead className="bg-bg-soft text-muted-2">
              <tr>
                <th className="px-3 py-2 text-start">{tx('الاسم', 'Name')}</th>
                <th className="px-3 py-2 text-start">{tx('النوع', 'Type')}</th>
                <th className="px-3 py-2 text-start">{tx('الموضوع', 'Subject')}</th>
                <th className="px-3 py-2 text-start">{tx('الوقت', 'Time')}</th>
              </tr>
            </thead>
            <tbody>
              {adLeads.map((l) => (
                <tr key={`${l.kind}-${l.id}`} className="border-t border-border-2 align-top">
                  <td className="px-3 py-2 font-semibold text-navy">{l.name}</td>
                  <td className="px-3 py-2">
                    <Link to={KIND[l.kind].to} className="font-semibold text-navy">
                      {KIND[l.kind][lang]}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-muted-2">{l.detail}</td>
                  <td className="px-3 py-2 text-muted">
                    {new Date(l.created_at).toLocaleString(ar ? 'ar' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Riyadh' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mb-2 font-heading text-[15px] font-bold text-navy">{tx('مقارنة مع بقية المصادر', 'Compared with other sources')}</div>
      <div className="mb-4 overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full min-w-[700px] text-[13px]">
          <thead className="bg-bg-soft text-muted-2">
            <tr>
              <th className="px-3 py-2 text-start">{tx('المصدر', 'Source')}</th>
              <th className="px-3 py-2 text-start">{tx('زيارات', 'Visits')}</th>
              <th className="px-3 py-2 text-start">{tx('نقرات واتساب', 'WhatsApp clicks')}</th>
              <th className="px-3 py-2 text-start">{tx('عروض أسعار ورسائل', 'Quotes & messages')}</th>
              <th className="px-3 py-2 text-start">{tx('طلبات خدمة', 'Service requests')}</th>
              <th className="px-3 py-2 text-start">{tx('حجوزات مواعيد', 'Bookings')}</th>
              <th className="px-3 py-2 text-start">{tx('حسابات جديدة', 'New accounts')}</th>
            </tr>
          </thead>
          <tbody>
            {CHANNELS.map((ch) => {
              const r = row(ch.key)
              const known = ch.key !== 'unknown'
              return (
                <tr key={ch.key} className={`border-t border-border-2 ${ch.key === 'google_ad' ? 'bg-gold/10 font-semibold text-navy' : ''}`}>
                  <td className="px-3 py-2">{ch[lang]}</td>
                  <td className="px-3 py-2">{known ? c(r.visits) : '—'}</td>
                  <td className="px-3 py-2">{known ? c(r.whatsapp) : '—'}</td>
                  <td className="px-3 py-2">{n(r.messages)}</td>
                  <td className="px-3 py-2">{n(r.requests)}</td>
                  <td className="px-3 py-2">{known ? c(r.bookings) : '—'}</td>
                  <td className="px-3 py-2">{known ? c(r.signups) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[12.5px] leading-6 text-muted">
        {tx(
          'نقرة واتساب تعني أن الزائر فتح المحادثة، ولا تؤكد أنه أرسل رسالة. ويُنسب الطلب إلى الإعلان إذا جاء من المتصفح نفسه خلال 60 يومًا من الضغط عليه. و«غير معروف» طلبات لم يُحفظ معها مصدر. وتُعدّ حجوزات المواعيد من 26 ديسمبر 2026، ولا تُطرح منها المواعيد الملغاة.',
          'A WhatsApp click means the visitor opened the chat, not that a message was sent. A request is credited to the ad when it comes from the same browser within 60 days of the click. “Unknown” is requests saved without a source. Bookings are counted from 26 December 2026, and cancelled ones are not subtracted.',
        )}
      </p>
    </div>
  )
}
