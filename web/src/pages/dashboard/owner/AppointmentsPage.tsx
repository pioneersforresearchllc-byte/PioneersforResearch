import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import {
  addHold,
  appointmentEnd,
  assignAppointment,
  cancelAppointment,
  closeDay,
  confirmHold,
  fmtDay,
  fmtTime,
  getDefaultTrainer,
  listAllAppointments,
  listClosedDays,
  listHolds,
  listOpenSlots,
  removeHold,
  reopenDay,
  riyadhDay,
  setDefaultTrainer,
  type Appointment,
  type AppointmentHold,
} from '@/lib/appointments'
import { listActiveTeachers } from '@/lib/courses'
import { AI_BOT_USERNAME } from '@/lib/chat'
import { listAgreementSigners } from '@/lib/consultantAgreement'
import { waNumber } from '@/lib/invoiceWhatsapp'
import { Agenda } from '@/components/Agenda'
import { WorkshopsManager } from '@/pages/dashboard/owner/WorkshopsPage'
import { PastSessions } from '@/components/SessionAttendance'
import { LoadingState } from '@/components/LoadingState'
import { EmptyState, ErrorState } from '@/components/EmptyState'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

const field = 'max-w-full rounded-md border border-border px-3 py-2 text-[13.5px]'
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

function TrainerSelect({ value, none, label, disabled, onChange }: { value: string | null; none: string; label: string; disabled: boolean; onChange: (id: string | null) => void }) {
  const { data: teachers } = useQuery({ queryKey: ['active-teachers'], queryFn: listActiveTeachers })
  // null = the agreement is not enforced yet (migration 0079 pending).
  const { data: signers } = useQuery({ queryKey: ['consultant-agreement-signers'], queryFn: listAgreementSigners })
  const trainers = teachers?.filter((x) => x.username !== AI_BOT_USERNAME)
  const unsigned = (id: string) => !!signers && !signers.has(id)
  const known = !value || (trainers ?? []).some((x) => x.id === value)
  const { lang } = useLanguage()
  return (
    <select aria-label={label} value={value ?? ''} disabled={disabled || !trainers} onChange={(e) => onChange(e.target.value || null)} className={field}>
      <option value="">{none}</option>
      {!known && <option value={value!}>{lang === 'ar' ? 'مدرّب غير نشط' : 'Inactive trainer'}</option>}
      {(trainers ?? []).map((x) => (
        <option key={x.id} value={x.id} disabled={unsigned(x.id) && x.id !== value}>
          {x.name}
          {unsigned(x.id) ? (lang === 'ar' ? ' (لم يوقّع الاتفاقية)' : ' (agreement not signed)') : ''}
        </option>
      ))}
    </select>
  )
}

/** Who receives new consultations without anyone assigning them. */
function DefaultTrainer() {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['default-appointment-trainer'], queryFn: getDefaultTrainer })
  const save = useMutation({ mutationFn: setDefaultTrainer, onSettled: () => void qc.invalidateQueries({ queryKey: ['default-appointment-trainer'] }) })
  return (
    <section className="mt-8 rounded-xl border border-border bg-white p-4 md:p-5">
      <h2 className="font-heading text-[16px] font-bold text-navy">{ar ? 'التحويل التلقائي للاستشارات' : 'Automatic assignment'}</h2>
      <p className="mb-3 mt-1 text-[13px] leading-6 text-muted">
        {ar ? 'كل استشارة جديدة تُحوَّل إلى هذا المدرّب فور حجزها. يمكنك تحويل أي استشارة إلى غيره من القائمة أعلاه.' : 'Every new consultation goes to this trainer as soon as it is booked. You can move any of them to someone else in the list above.'}
      </p>
      <TrainerSelect
        label={ar ? 'المدرّب الافتراضي' : 'Default trainer'}
        none={ar ? 'بدون تحويل تلقائي (تبقى عند الإدارة)' : 'None (the admins keep them)'}
        value={save.isPending ? save.variables : (q.data ?? null)}
        disabled={q.isLoading || save.isPending}
        onChange={(id) => save.mutate(id)}
      />
      {(q.isError || save.isError) && <p role="alert" className="mt-2 text-[13px] text-error">{ar ? 'تعذّر الحفظ أو التحميل، حاول مجددًا.' : 'Could not load or save. Please try again.'}</p>}
    </section>
  )
}

function HoldActions({ h, onChanged }: { h: AppointmentHold; onChanged: () => void }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const confirm = useMutation({ mutationFn: () => confirmHold(h.id, name), onSettled: onChanged })
  const remove = useMutation({ mutationFn: () => removeHold(h.id), onSettled: onChanged })
  const wa = waNumber(h.phone)
  if (naming && h.expires_at) {
    return (
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          confirm.mutate()
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <input autoFocus aria-label={ar ? 'اسم العميل' : 'Client name'} placeholder={ar ? 'اسم العميل (اختياري)' : 'Client name (optional)'} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={field} />
        <Button type="submit" variant="gold" loading={confirm.isPending}>{ar ? 'حفظ التأكيد' : 'Save'}</Button>
        <button type="button" onClick={() => setNaming(false)} className="px-2 py-2 text-[13px] text-muted">{ar ? 'رجوع' : 'Back'}</button>
        {confirm.isError && <span role="alert" className="text-[13px] text-error">{ar ? 'تعذّر التأكيد. ربما انتهى الحجز المؤقت، حدّث الصفحة.' : 'Could not confirm. It may have expired; refresh the page.'}</span>}
      </form>
    )
  }
  return (
    <>
      {h.expires_at && <Button variant="gold" onClick={() => setNaming(true)}>{ar ? 'تأكيد الموعد' : 'Confirm'}</Button>}
      {wa && (
        <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className={buttonClasses('outline', 'md')}>
          {ar ? 'واتساب' : 'WhatsApp'}
        </a>
      )}
      <button
        type="button"
        disabled={remove.isPending}
        onClick={() => {
          if (window.confirm(ar ? 'إلغاء هذا الحجز؟ سيعود الوقت متاحًا على الموقع.' : 'Remove this? The time will open again on the site.')) remove.mutate()
        }}
        className="px-2 py-2 text-[13px] text-muted hover:text-error"
      >
        {ar ? 'إلغاء' : 'Remove'}
      </button>
      {remove.isError && <span role="alert" className="text-[13px] text-error">{ar ? 'تعذّر الإلغاء، حاول مجددًا.' : 'Could not remove. Please try again.'}</span>}
    </>
  )
}

/** Keep a time for someone who booked by phone or WhatsApp. */
function ManualHold({ onDone, onChanged }: { onDone: () => void; onChanged: () => void }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const slots = useQuery({ queryKey: ['open-slots'], queryFn: listOpenSlots })
  const [at, setAt] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const save = useMutation({
    mutationFn: () => addHold(Number(at), name, phone),
    onSettled: onChanged,
    onSuccess: (ok) => {
      if (ok) onDone()
      else setAt('')
    },
  })
  const days = [...new Set((slots.data ?? []).map((s) => riyadhDay(s)))]
  return (
    <section className="mb-5 rounded-xl border border-border bg-white p-4 md:p-5">
      <h2 className="font-heading text-[16px] font-bold text-navy">{ar ? 'حجز وقت يدويًا' : 'Keep a time'}</h2>
      <p className="mb-3 mt-1 text-[13px] leading-6 text-muted">
        {ar ? 'لمن اتفقت معه عبر واتساب أو الهاتف. يختفي الوقت من صفحة الحجز فورًا.' : 'For someone you agreed with by WhatsApp or phone. The time leaves the booking page at once.'}
      </p>
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          if (at) save.mutate()
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <select required aria-label={ar ? 'الوقت' : 'Time'} value={at} disabled={!slots.data} onChange={(e) => setAt(e.target.value)} className={field}>
          <option value="">{slots.isLoading ? '…' : ar ? 'اختر الوقت' : 'Pick a time'}</option>
          {days.map((d) => (
            <optgroup key={d} label={fmtDay(d, lang)}>
              {slots.data!.filter((s) => riyadhDay(s) === d).map((s) => (
                <option key={s} value={s}>
                  {fmtDay(d, lang)}، {fmtTime(s, lang)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <input required aria-label={ar ? 'اسم العميل' : 'Client name'} placeholder={ar ? 'اسم العميل' : 'Client name'} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={field} />
        <input type="tel" dir="ltr" aria-label={ar ? 'رقم الجوال (اختياري)' : 'Mobile (optional)'} placeholder={ar ? 'رقم الجوال (اختياري)' : 'Mobile (optional)'} maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} className={`${field} text-start`} />
        <Button type="submit" loading={save.isPending}>{ar ? 'حجز الوقت' : 'Keep it'}</Button>
        <button type="button" onClick={onDone} className="px-2 py-2 text-[13px] text-muted">{ar ? 'إغلاق' : 'Close'}</button>
      </form>
      {(slots.isError || save.isError || save.data === false) && (
        <p role="alert" className="mt-2 text-[13px] text-error">
          {save.data === false ? (ar ? 'حُجز هذا الوقت قبل لحظات. اختر وقتًا آخر.' : 'This time was just taken. Pick another.') : ar ? 'تعذّر التحميل أو الحفظ، حاول مجددًا.' : 'Could not load or save. Please try again.'}
        </p>
      )}
    </section>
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
  { key: 'attendance', ar: 'سجل الحضور', en: 'Attendance' },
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

  const assign = useMutation({
    mutationFn: (v: { id: string; trainer: string | null }) => assignAppointment(v.id, v.trainer),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['all-appointments'] }),
  })

  const [keeping, setKeeping] = useState(false)
  const holds = useQuery({ queryKey: ['appointment-holds'], queryFn: listHolds, refetchInterval: 60_000 })
  const holdsChanged = () => {
    void qc.invalidateQueries({ queryKey: ['appointment-holds'] })
    void qc.invalidateQueries({ queryKey: ['open-slots'] })
  }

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
        <div className="flex flex-wrap gap-2">
          {tab === 'next' && (
            <Button aria-expanded={keeping} onClick={() => setKeeping((v) => !v)}>
              <Icon name="calendar" /> {ar ? 'حجز وقت يدويًا' : 'Keep a time'}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(BOOK_URL).then(() => setCopied(true))
            }}
          >
            <Icon name="link" /> {copied ? (ar ? 'نُسخ الرابط' : 'Link copied') : ar ? 'نسخ رابط الحجز' : 'Copy booking link'}
          </Button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((x) => (
          <Button key={x.key} size="sm" variant={tab === x.key ? 'primary' : 'outline'} aria-pressed={tab === x.key} onClick={() => setParams(x.key === 'next' ? {} : { tab: x.key }, { replace: true })}>
            {ar ? x.ar : x.en}
          </Button>
        ))}
      </div>

      {tab === 'workshops' && <WorkshopsManager />}
      {tab === 'attendance' && <PastSessions />}

      {tab === 'next' && (
        <>
          {cancel.isError && <p role="alert" className="mb-3 text-[13px] text-error">{ar ? 'تعذّر الإلغاء، حاول مجددًا.' : 'Could not cancel. Please try again.'}</p>}
          {assign.isError && <p role="alert" className="mb-3 text-[13px] text-error">{ar ? 'تعذّر تحويل الاستشارة، حاول مجددًا.' : 'Could not assign the consultation. Please try again.'}</p>}
          {keeping && <ManualHold onDone={() => setKeeping(false)} onChanged={holdsChanged} />}
          <Agenda
            role="owner"
            holds={holds}
            holdActions={(h) => <HoldActions h={h} onChanged={holdsChanged} />}
            appointments={{ data: upcoming, isLoading: q.isLoading, isError: q.isError, refetch: q.refetch }}
            appointmentActions={(a) => (
              <>
                <span className="flex max-w-full items-center gap-2 text-[13px] text-muted">
                  {ar ? 'المدرّب' : 'Trainer'}
                  <TrainerSelect
                    label={ar ? `المدرّب المسؤول عن استشارة ${a.client_name}` : `Trainer for ${a.client_name}’s consultation`}
                    none={ar ? 'عند الإدارة' : 'With the admins'}
                    value={assign.isPending && assign.variables.id === a.id ? assign.variables.trainer : (a.assigned_to ?? null)}
                    disabled={assign.isPending}
                    onChange={(trainer) => assign.mutate({ id: a.id, trainer })}
                  />
                </span>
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
          <DefaultTrainer />
          <ClosedDays bookedOn={(d) => [...upcoming, ...(holds.data ?? [])].filter((a) => riyadhDay(a.starts_at) === d).length} />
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
