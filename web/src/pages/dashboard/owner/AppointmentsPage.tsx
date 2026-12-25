import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import {
  appointmentEnd,
  cancelAppointment,
  closeDay,
  fmtDay,
  fmtTime,
  listAllAppointments,
  listClosedDays,
  reopenDay,
  riyadhDay,
  type Appointment,
} from '@/lib/appointments'
import { waNumber } from '@/lib/invoiceWhatsapp'
import { Agenda } from '@/components/Agenda'
import { WorkshopsManager } from '@/pages/dashboard/owner/WorkshopsPage'
import { LoadingState } from '@/components/LoadingState'
import { EmptyState, ErrorState } from '@/components/EmptyState'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

const field = 'rounded-md border border-border px-3 py-2 text-[13.5px]'
const BOOK_URL = 'https://pioneersresearch.com/book'

function WhatsAppLink({ a }: { a: Appointment }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const wa = waNumber(a.client_phone)
  if (!wa) return null
  const when = `${fmtDay(riyadhDay(a.starts_at), lang)}، ${fmtTime(a.starts_at, lang)}`
  const text = a.status === 'cancelled'
    ? (ar ? `مرحبًا ${a.client_name}، نعتذر عن إلغاء موعدك ${when}. يمكنك اختيار موعد آخر من هنا: ${BOOK_URL}` : `Hello ${a.client_name}, we're sorry your appointment on ${when} was cancelled. Pick another time here: ${BOOK_URL}`)
    : (ar ? `مرحبًا ${a.client_name}، بخصوص موعدك ${when}. رابط الدخول: ${BOOK_URL}` : `Hello ${a.client_name}, about your appointment on ${when}. Join here: ${BOOK_URL}`)
  return (
    <a href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className={buttonClasses('outline', 'md')}>
      {ar ? 'واتساب' : 'WhatsApp'}
    </a>
  )
}

function PastRow({ a }: { a: Appointment }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-white p-4">
      <div className="min-w-0 flex-1 basis-64">
        <div className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-navy">
          <span>{fmtDay(riyadhDay(a.starts_at), lang)}، {fmtTime(a.starts_at, lang)}</span>
          <span className="font-semibold">{a.client_name}</span>
          {a.status === 'cancelled' && (
            <span className="rounded-full bg-error-bg px-2.5 py-0.5 text-[11px] font-semibold text-error">
              {a.cancelled_by_client ? (ar ? 'ألغاه العميل' : 'Cancelled by client') : ar ? 'ملغى' : 'Cancelled'}
            </span>
          )}
        </div>
        <p className="mt-1 whitespace-pre-line break-words text-[13.5px] leading-6 text-muted">{a.topic}</p>
      </div>
      <WhatsAppLink a={a} />
    </li>
  )
}

function ClosedDays({ bookedOn }: { bookedOn: (day: string) => number }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const qc = useQueryClient()
  const { data } = useQuery({ queryKey: ['closed-days'], queryFn: listClosedDays })
  const [day, setDay] = useState('')
  const [note, setNote] = useState('')
  const refresh = () => void qc.invalidateQueries({ queryKey: ['closed-days'] })
  const close = useMutation({
    mutationFn: () => closeDay(day, note),
    onSuccess: () => {
      setDay('')
      setNote('')
      refresh()
    },
  })
  const reopen = useMutation({ mutationFn: reopenDay, onSuccess: refresh })
  const clash = day ? bookedOn(day) : 0
  return (
    <section className="mt-8 rounded-xl border border-border bg-white p-4 md:p-5">
      <h2 className="font-heading text-[16px] font-bold text-navy">{ar ? 'إغلاق يوم' : 'Close a day'}</h2>
      <p className="mb-3 mt-1 text-[13px] leading-6 text-muted">
        {ar ? 'لا يظهر اليوم المغلق للعملاء. المواعيد المحجوزة فيه لا تُلغى تلقائيًا.' : 'Clients can’t see a closed day. Appointments already booked on it are not cancelled.'}
      </p>
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          if (day) close.mutate()
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <input type="date" required aria-label={ar ? 'اليوم' : 'Day'} min={riyadhDay(Date.now())} value={day} onChange={(e) => setDay(e.target.value)} className={field} />
        <input aria-label={ar ? 'السبب (اختياري)' : 'Reason (optional)'} placeholder={ar ? 'السبب (اختياري)' : 'Reason (optional)'} value={note} onChange={(e) => setNote(e.target.value)} className={field} />
        <Button type="submit" loading={close.isPending}>{ar ? 'إغلاق اليوم' : 'Close day'}</Button>
      </form>
      {clash > 0 && <p className="mt-2 text-[13px] text-error">{ar ? `في هذا اليوم مواعيد محجوزة: ${clash}` : `Appointments booked on this day: ${clash}`}</p>}
      {(close.isError || reopen.isError) && <p role="alert" className="mt-2 text-[13px] text-error">{ar ? 'تعذّر الحفظ، حاول مجددًا.' : 'Could not save. Please try again.'}</p>}
      {(data ?? []).length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {data!.map((d) => (
            <li key={d.day} className="flex items-center justify-between gap-3 border-t border-border pt-2 text-[13.5px] text-navy">
              <span>{fmtDay(d.day, lang)}{d.note ? ` (${d.note})` : ''}</span>
              <button type="button" disabled={reopen.isPending} onClick={() => reopen.mutate(d.day)} className="px-2 py-1 font-semibold text-accent">
                {ar ? 'إعادة الفتح' : 'Reopen'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const TABS = [
  { key: 'next', ar: 'القادمة', en: 'Upcoming' },
  { key: 'workshops', ar: 'إدارة الورش', en: 'Manage workshops' },
  { key: 'past', ar: 'الاستشارات السابقة والملغاة', en: 'Past & cancelled consultations' },
] as const

/** Owner: all upcoming classes, workshops and consultations in one list, with
 * workshop management, past bookings and closed days. `?tab=` picks the tab. */
export function OwnerAppointmentsPage() {
  const { t, lang } = useLanguage()
  const ar = lang === 'ar'
  const qc = useQueryClient()
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((x) => x.key === params.get('tab'))?.key ?? 'next'
  const [copied, setCopied] = useState(false)
  const q = useQuery({ queryKey: ['all-appointments'], queryFn: listAllAppointments, refetchInterval: 60_000 })
  const cancel = useMutation({ mutationFn: cancelAppointment, onSettled: () => void qc.invalidateQueries({ queryKey: ['all-appointments'] }) })

  const now = Date.now()
  const all = q.data ?? []
  const upcoming = all.filter((a) => a.status === 'booked' && appointmentEnd(a) > now)
  const past = all.filter((a) => !upcoming.includes(a))

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-bold text-navy">{t('tab.appointments')}</h1>
          <p className="mt-1 text-[13px] leading-6 text-muted">
            {ar ? 'الحصص والورش المباشرة والاستشارات القادمة، بتوقيت السعودية.' : 'Upcoming classes, live workshops and consultations, in Saudi time.'}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            void navigator.clipboard.writeText(BOOK_URL).then(() => setCopied(true))
          }}
        >
          <Icon name="link" /> {copied ? (ar ? 'نُسخ الرابط' : 'Link copied') : ar ? 'نسخ رابط الحجز' : 'Copy booking link'}
        </Button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((x) => (
          <Button key={x.key} size="sm" variant={tab === x.key ? 'primary' : 'outline'} aria-pressed={tab === x.key} onClick={() => setParams(x.key === 'next' ? {} : { tab: x.key }, { replace: true })}>
            {ar ? x.ar : x.en}
          </Button>
        ))}
      </div>

      {tab === 'workshops' && <WorkshopsManager />}

      {tab === 'next' && (
        <>
          {cancel.isError && <p role="alert" className="mb-3 text-[13px] text-error">{ar ? 'تعذّر الإلغاء، حاول مجددًا.' : 'Could not cancel. Please try again.'}</p>}
          <Agenda
            role="owner"
            appointments={{ data: upcoming, isLoading: q.isLoading, isError: q.isError, refetch: q.refetch }}
            appointmentActions={(a) => (
              <>
                <WhatsAppLink a={a} />
                <button
                  type="button"
                  disabled={cancel.isPending}
                  onClick={() => {
                    if (window.confirm(ar ? `إلغاء موعد ${a.client_name}؟ سيصله إشعار بالإلغاء.` : `Cancel ${a.client_name}’s appointment? They will be notified.`)) cancel.mutate(a.id)
                  }}
                  className="px-2 py-2 text-[13px] text-muted hover:text-error"
                >
                  {ar ? 'إلغاء' : 'Cancel'}
                </button>
              </>
            )}
          />
          <ClosedDays bookedOn={(d) => upcoming.filter((a) => riyadhDay(a.starts_at) === d).length} />
        </>
      )}

      {tab === 'past' &&
        (q.isLoading ? (
          <LoadingState />
        ) : q.isError ? (
          <ErrorState onRetry={() => void q.refetch()} />
        ) : past.length === 0 ? (
          <EmptyState title={ar ? 'لا توجد استشارات سابقة' : 'No past consultations'} />
        ) : (
          <ul className="flex flex-col gap-2.5">{past.map((a) => <PastRow key={a.id} a={a} />)}</ul>
        ))}
    </div>
  )
}
