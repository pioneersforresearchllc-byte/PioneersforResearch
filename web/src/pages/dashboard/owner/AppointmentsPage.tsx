import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import {
  appointmentEnd,
  canJoinAppointment,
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
import { LoadingState } from '@/components/LoadingState'
import { EmptyState, ErrorState } from '@/components/EmptyState'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

const field = 'rounded-md border border-border px-3 py-2 text-[13.5px]'
const BOOK_URL = 'https://pioneersresearch.com/book'

function Row({ a, past, onCancel, busy }: { a: Appointment; past: boolean; onCancel: () => void; busy: boolean }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const navigate = useNavigate()
  const wa = waNumber(a.client_phone)
  const when = `${fmtDay(riyadhDay(a.starts_at), lang)}، ${fmtTime(a.starts_at, lang)}`
  const text = a.status === 'cancelled'
    ? (ar ? `مرحبًا ${a.client_name}، نعتذر عن إلغاء موعدك ${when}. يمكنك اختيار موعد آخر من هنا: ${BOOK_URL}` : `Hello ${a.client_name}, we're sorry your appointment on ${when} was cancelled. Pick another time here: ${BOOK_URL}`)
    : (ar ? `مرحبًا ${a.client_name}، بخصوص موعدك ${when}. رابط الدخول: ${BOOK_URL}` : `Hello ${a.client_name}, about your appointment on ${when}. Join here: ${BOOK_URL}`)
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-white p-4">
      <div className="min-w-0 flex-1 basis-64">
        <div className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-navy">
          <span>{past || a.status === 'cancelled' ? when : fmtTime(a.starts_at, lang)}</span>
          <span className="font-semibold">{a.client_name}</span>
          {a.status === 'cancelled' && (
            <span className="rounded-full bg-error-bg px-2.5 py-0.5 text-[11px] font-semibold text-error">
              {a.cancelled_by_client ? (ar ? 'ألغاه العميل' : 'Cancelled by client') : ar ? 'ملغى' : 'Cancelled'}
            </span>
          )}
        </div>
        <p className="mt-1 whitespace-pre-line break-words text-[13.5px] leading-6 text-muted">{a.topic}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!past && a.status === 'booked' && (
          <Button variant="gold" disabled={!canJoinAppointment(a)} title={ar ? 'يفتح قبل الموعد بـ15 دقيقة' : 'Opens 15 minutes before'} onClick={() => navigate(`/group-call/${a.session_id}`)}>
            <Icon name="video" /> {ar ? 'دخول الاجتماع' : 'Join meeting'}
          </Button>
        )}
        {wa && (
          <a href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className={buttonClasses('outline', 'md')}>
            {ar ? 'واتساب' : 'WhatsApp'}
          </a>
        )}
        {!past && a.status === 'booked' && (
          <button type="button" disabled={busy} onClick={onCancel} className="px-2 py-2 text-[13px] text-muted hover:text-error">
            {ar ? 'إلغاء' : 'Cancel'}
          </button>
        )}
      </div>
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

/** Owner: upcoming consultation bookings, past ones, and closed days. */
export function OwnerAppointmentsPage() {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const qc = useQueryClient()
  const [tab, setTab] = useState<'next' | 'past'>('next')
  const [copied, setCopied] = useState(false)
  const q = useQuery({ queryKey: ['all-appointments'], queryFn: listAllAppointments, refetchInterval: 60_000 })
  const cancel = useMutation({ mutationFn: cancelAppointment, onSettled: () => void qc.invalidateQueries({ queryKey: ['all-appointments'] }) })

  if (q.isLoading) return <LoadingState />
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />

  const now = Date.now()
  const all = q.data ?? []
  const upcoming = all.filter((a) => a.status === 'booked' && appointmentEnd(a) > now).reverse()
  const past = all.filter((a) => !upcoming.includes(a))
  const days = [...new Set(upcoming.map((a) => riyadhDay(a.starts_at)))]
  const row = (a: Appointment, isPast: boolean) => (
    <Row
      key={a.id}
      a={a}
      past={isPast}
      busy={cancel.isPending}
      onCancel={() => {
        if (window.confirm(ar ? `إلغاء موعد ${a.client_name}؟ سيصله إشعار بالإلغاء.` : `Cancel ${a.client_name}’s appointment? They will be notified.`)) cancel.mutate(a.id)
      }}
    />
  )

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-bold text-navy">{ar ? 'المواعيد' : 'Appointments'}</h1>
          <p className="mt-1 text-[13px] leading-6 text-muted">
            {ar ? 'حجوزات الاستشارات، بتوقيت السعودية. يفتح زر الدخول قبل الموعد بـ15 دقيقة.' : 'Consultation bookings, in Saudi time. Joining opens 15 minutes before the start.'}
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

      <div className="mb-4 flex gap-2">
        {(['next', 'past'] as const).map((k) => (
          <Button key={k} size="sm" variant={tab === k ? 'primary' : 'outline'} aria-pressed={tab === k} onClick={() => setTab(k)}>
            {k === 'next' ? `${ar ? 'القادمة' : 'Upcoming'} (${upcoming.length})` : ar ? 'السابقة والملغاة' : 'Past & cancelled'}
          </Button>
        ))}
      </div>
      {cancel.isError && <p role="alert" className="mb-3 text-[13px] text-error">{ar ? 'تعذّر الإلغاء، حاول مجددًا.' : 'Could not cancel. Please try again.'}</p>}

      {tab === 'next' ? (
        days.length === 0 ? (
          <EmptyState title={ar ? 'لا توجد مواعيد قادمة' : 'No upcoming appointments'} />
        ) : (
          days.map((d) => (
            <section key={d} className="mb-5">
              <h2 className="mb-2 text-[14px] font-bold text-navy">{fmtDay(d, lang)}</h2>
              <ul className="flex flex-col gap-2.5">{upcoming.filter((a) => riyadhDay(a.starts_at) === d).map((a) => row(a, false))}</ul>
            </section>
          ))
        )
      ) : past.length === 0 ? (
        <EmptyState title={ar ? 'لا توجد مواعيد سابقة' : 'No past appointments'} />
      ) : (
        <ul className="flex flex-col gap-2.5">{past.map((a) => row(a, true))}</ul>
      )}

      <ClosedDays bookedOn={(d) => upcoming.filter((a) => riyadhDay(a.starts_at) === d).length} />
    </div>
  )
}
