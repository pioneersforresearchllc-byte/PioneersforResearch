import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { useStaticPageMeta } from '@/lib/useDocumentMeta'
import { trackBooking } from '@/lib/marketing'
import { fetchSiteContent, resolveWhatsapp } from '@/lib/content'
import { JOIN_WINDOW_MIN } from '@/lib/groupSessions'
import {
  APPOINTMENT_MINUTES,
  bookAppointment,
  canJoinAppointment,
  cancelAppointment,
  fmtDay,
  fmtTime,
  HOLD_HOURS,
  holdSlot,
  listMyAppointments,
  listOpenSlots,
  riyadhDay,
  type Appointment,
  type BookResult,
  type HoldResult,
} from '@/lib/appointments'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

const pad = (n: number) => String(n).padStart(2, '0')
const WEEKDAYS = { ar: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] }
const CONFETTI = ['#c9a24b', '#e0bb68', '#ffffff', '#14335c', '#f0d69a']

/** One burst when a booking succeeds; hidden for people who reduce motion. */
function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 44 }, (_, i) => ({
      color: CONFETTI[i % CONFETTI.length],
      x: Math.random() * 520 - 260,
      y: Math.random() * -240 - 40,
      turn: Math.random() * 900 - 450,
      delay: Math.random() * 0.15,
    })),
  )
  return (
    <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-24 z-10">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="book-confetti"
          style={{ background: p.color, animationDelay: `${p.delay}s`, '--cx': `${p.x}px`, '--cy': `${p.y}px`, '--cr': `${p.turn}deg` } as React.CSSProperties}
        />
      ))}
    </span>
  )
}

function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="#25D366" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.885-9.885 9.885M20.52 3.449C18.24 1.245 15.24 0 12.045 0 5.463 0 .104 5.334.101 11.892c0 2.096.549 4.14 1.595 5.945L0 24l6.335-1.652a12.062 12.062 0 0 0 5.71 1.447h.006c6.585 0 11.946-5.335 11.949-11.896 0-3.176-1.24-6.165-3.49-8.411" />
    </svg>
  )
}

function MyAppointments({ items, onChanged }: { items: Appointment[]; onChanged: () => void }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const navigate = useNavigate()
  const cancel = useMutation({ mutationFn: cancelAppointment, onSettled: onChanged })
  return (
    <section className="book-card mb-6 p-5 md:p-6" aria-label={ar ? 'مواعيدي القادمة' : 'My upcoming appointments'}>
      <h2 className="font-heading mb-3 text-[18px] font-bold">{ar ? 'مواعيدي القادمة' : 'My upcoming appointments'}</h2>
      <ul className="flex flex-col gap-3">
        {items.map((a) => {
          const joinable = canJoinAppointment(a)
          return (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--book-line)] pt-3 first:border-t-0 first:pt-0">
              <div>
                <div className="text-[15px] font-semibold">
                  {fmtDay(riyadhDay(a.starts_at), lang)}، {fmtTime(a.starts_at, lang)}
                </div>
                <div className="text-[13px] text-[var(--book-dim)]">
                  {joinable
                    ? a.topic
                    : ar
                      ? `يفتح زر الدخول قبل الموعد بـ${JOIN_WINDOW_MIN} دقيقة`
                      : `You can join ${JOIN_WINDOW_MIN} minutes before the start`}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="gold" disabled={!joinable} onClick={() => navigate(`/group-call/${a.session_id}`)}>
                  <Icon name="video" /> {ar ? 'دخول الاجتماع' : 'Join meeting'}
                </Button>
                <button
                  type="button"
                  disabled={cancel.isPending}
                  onClick={() => {
                    if (window.confirm(ar ? 'هل تريد إلغاء هذا الموعد؟' : 'Cancel this appointment?')) cancel.mutate(a.id)
                  }}
                  className="px-2 py-2 text-[13px] text-[var(--book-dim)] underline-offset-2 hover:underline"
                >
                  {ar ? 'إلغاء الموعد' : 'Cancel'}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      {cancel.isError && <div role="alert" className="mt-3 text-[13px] text-[var(--book-err)]">{ar ? 'تعذّر الإلغاء، حاول مجددًا.' : 'Could not cancel. Please try again.'}</div>}
    </section>
  )
}

/**
 * /book: pick an open 30-minute time and book it. Anyone can browse the times;
 * booking needs an account because the meeting runs in the platform's own
 * video room. The chosen time travels through sign-in as ?at=<epoch ms>.
 */
export function BookingPage() {
  const { session, profile } = useAuth()
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)
  useStaticPageMeta('/book')
  const qc = useQueryClient()
  const [params, setParams] = useSearchParams()

  const slotsQ = useQuery({ queryKey: ['open-slots'], queryFn: listOpenSlots, refetchInterval: 60_000 })
  const mineQ = useQuery({ queryKey: ['my-appointments', profile?.id], enabled: !!profile, queryFn: () => listMyAppointments(profile!.id), refetchInterval: 60_000 })

  const { data: content } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  const whatsapp = resolveWhatsapp(content)

  const byDay = useMemo(() => {
    const map = new Map<string, number[]>()
    for (const at of slotsQ.data ?? []) {
      const day = riyadhDay(at)
      map.set(day, [...(map.get(day) ?? []), at])
    }
    return map
  }, [slotsQ.data])

  const at = Number(params.get('at')) || null
  const slot = at !== null && (slotsQ.data ?? []).includes(at) ? at : null
  const firstDay = byDay.keys().next().value as string | undefined
  const [pickedDay, setPickedDay] = useState<string | null>(null)
  const day = pickedDay ?? (slot ? riyadhDay(slot) : firstDay) ?? riyadhDay(Date.now())
  const [pickedMonth, setPickedMonth] = useState<string | null>(null)
  const month = pickedMonth ?? day.slice(0, 7)
  const daySlots = byDay.get(day) ?? []

  const [topic, setTopic] = useState('')
  const [notice, setNotice] = useState('')
  const [booked, setBooked] = useState<number | null>(null)

  // A time sent on WhatsApp: null result while the request is on its way.
  const [sent, setSent] = useState<{ at: number; result: HoldResult | 'error' | null } | null>(null)

  const selectSlot = (next: number | null) => {
    setNotice('')
    setSent(null)
    setParams(next ? { at: String(next) } : {}, { replace: true, preventScrollReset: true })
  }

  const messages: Record<Exclude<BookResult, 'ok'>, string> = {
    taken: tx('حُجز هذا الموعد قبل لحظات. اختر وقتًا آخر.', 'This time was just taken. Please pick another.'),
    limit: tx('لديك موعدان قادمان، وهذا هو الحد الأقصى. ألغِ أحدهما لتحجز غيره.', 'You already have two upcoming appointments, which is the limit. Cancel one to book another.'),
    phone: tx('أضف رقم جوالك من صفحة «حسابي» ثم أكمل الحجز.', 'Add your mobile number in “My account”, then finish booking.'),
    topic: tx('اكتب موضوع الاستشارة في سطر واحد على الأقل.', 'Write what you want to discuss.'),
    not_allowed: tx('حسابك غير مفعّل للحجز بعد. تواصل معنا لنساعدك.', 'Your account can’t book yet. Contact us and we’ll help.'),
  }

  const book = useMutation({
    mutationFn: (target: number) => bookAppointment(target, topic.trim()),
    onSuccess: (res, target) => {
      void qc.invalidateQueries({ queryKey: ['open-slots'] })
      void qc.invalidateQueries({ queryKey: ['my-appointments'] })
      if (res !== 'ok') {
        if (res === 'taken') selectSlot(null)
        setNotice(messages[res])
        return
      }
      trackBooking()
      setBooked(target)
      setTopic('')
      selectSlot(null)
    },
    onError: () => setNotice(tx('تعذّر الحجز، تحقق من اتصالك وحاول مجددًا.', 'Could not book. Check your connection and try again.')),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!slot) return
    if (topic.trim().length < 3) {
      setNotice(messages.topic)
      return
    }
    setNotice('')
    book.mutate(slot)
  }

  // ── Month grid (weeks start on Sunday, as in Saudi calendars) ──
  const [y, m] = month.split('-').map(Number)
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const days = Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`)
  const months = [...new Set([...byDay.keys()].map((d) => d.slice(0, 7)))]
  const prev = months.filter((x) => x < month).pop()
  const next = months.find((x) => x > month)
  const monthName = new Intl.DateTimeFormat(ar ? 'ar-u-ca-gregory-nu-latn' : 'en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)))

  const mine = mineQ.data ?? []
  const loginTo = `/login?redirect=${encodeURIComponent(slot ? `/book?at=${slot}` : '/book')}`
  const registerTo = `/register?redirect=${encodeURIComponent(slot ? `/book?at=${slot}` : '/book')}`
  // Without an account the visitor sends the chosen time from their own
  // WhatsApp. The time is kept for a few hours while the team confirms it.
  const whatsappHref = (target: number) =>
    `https://wa.me/${whatsapp}?text=${encodeURIComponent(
      [
        tx(`السلام عليكم، أرغب في حجز موعد استشارة لمدة ${APPOINTMENT_MINUTES} دقيقة.`, `Hello, I would like to book a ${APPOINTMENT_MINUTES}-minute consultation.`),
        tx(`الموعد: ${fmtDay(riyadhDay(target), lang)}، ${fmtTime(target, lang)} (بتوقيت السعودية)`, `Time: ${fmtDay(riyadhDay(target), lang)}, ${fmtTime(target, lang)} (Saudi time)`),
        tx('الاسم: ', 'Name: '),
        tx('موضوع الاستشارة: ', 'Topic: '),
      ].join('\n'),
    )}`

  const sendOnWhatsapp = (target: number) => {
    setSent({ at: target, result: null })
    void holdSlot(target)
      .catch(() => 'error' as const)
      .then((result) => {
        setSent((cur) => (cur?.at === target ? { at: target, result } : cur))
        void qc.invalidateQueries({ queryKey: ['open-slots'] })
      })
  }

  return (
    <div className="ink-surface overflow-hidden px-4 py-12 md:px-16 md:py-20">
      <div className="relative mx-auto max-w-4xl">
        <header className="mb-8 text-center md:mb-10">
          <h1 className="font-heading text-[32px] font-bold leading-tight text-white md:text-[48px]">{tx('احجز موعد استشارة', 'Book a consultation')}</h1>
          <p className="mx-auto mt-4 max-w-xl text-[15.5px] leading-8 text-[#a9b6c9]">
            {tx('اجتماع بالفيديو داخل المنصة لمدة 30 دقيقة. اختر اليوم والوقت المناسبين لك.', 'A 30-minute video meeting inside the platform. Pick the day and time that suit you.')}
          </p>
        </header>

        {booked !== null && (
          <section role="status" className="book-card relative mb-6 px-5 py-8 text-center">
            <Confetti />
            <span className="book-dial mx-auto mb-4 h-20 w-20 text-[30px]"><Icon name="check" /></span>
            <h2 className="font-heading text-[24px] font-bold">{tx('تم حجز موعدك', 'You’re booked')}</h2>
            <p className="mt-2 text-[16px] font-semibold">
              {fmtDay(riyadhDay(booked), lang)}، {fmtTime(booked, lang)}
            </p>
            <p className="mx-auto mt-2 max-w-md text-[14px] leading-7 text-[var(--book-dim)]">
              {tx('ادخل الاجتماع من هذه الصفحة في وقت الموعد، وتجده في «مواعيدي القادمة».', 'Join from this page at the time of your appointment, under “My upcoming appointments”.')}
            </p>
          </section>
        )}

        {mine.length > 0 && <MyAppointments items={mine} onChanged={() => { void qc.invalidateQueries({ queryKey: ['open-slots'] }); void qc.invalidateQueries({ queryKey: ['my-appointments'] }) }} />}

        <section className="book-card grid md:grid-cols-[1.15fr_1fr]">
          {/* Calendar */}
          <div className="p-5 md:p-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[18px] font-semibold">
                {monthName} <span className="font-normal text-[var(--book-dim)]">{y}</span>
              </h2>
              <div className="flex gap-1">
                {([['prev', prev, tx('الشهر السابق', 'Previous month')], ['next', next, tx('الشهر التالي', 'Next month')]] as const).map(([k, target, label]) => (
                  <button key={k} type="button" aria-label={label} disabled={!target} onClick={() => setPickedMonth(target!)} className="flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-30">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="rtl:-scale-x-100">
                      <path d={k === 'prev' ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'} />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-7 text-center">
              {WEEKDAYS[lang].map((w) => (
                <span key={w} className="pb-2 text-[11.5px] text-[var(--book-dim)]">{w}</span>
              ))}
              {days.map((d, i) => {
                const open = byDay.has(d)
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={!open}
                    aria-pressed={d === day && open}
                    aria-label={`${fmtDay(d, lang)}${open ? '' : tx('، غير متاح', ', unavailable')}`}
                    onClick={() => {
                      setPickedDay(d)
                      setPickedMonth(null)
                      selectSlot(null)
                    }}
                    style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
                    className="book-day"
                  >
                    {i + 1}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Times of the chosen day */}
          <div className="border-t border-[var(--book-line)] p-5 md:border-s md:border-t-0 md:p-8">
            {slotsQ.isLoading ? (
              <div className="py-16 text-center text-[14px] text-[var(--book-dim)]" aria-busy="true">{tx('جارٍ تحميل المواعيد…', 'Loading times…')}</div>
            ) : slotsQ.isError ? (
              <div className="py-12 text-center text-[14px] leading-7">
                {tx('تعذّر تحميل المواعيد.', 'Couldn’t load the times.')}{' '}
                <button type="button" onClick={() => void slotsQ.refetch()} className="font-semibold underline">{tx('إعادة المحاولة', 'Try again')}</button>
              </div>
            ) : byDay.size === 0 ? (
              <div className="py-12 text-center text-[14px] leading-7">
                {tx('لا توجد مواعيد متاحة حاليًا.', 'No times are open right now.')}{' '}
                <Link to="/contact" className="font-semibold text-inherit underline">{tx('راسلنا', 'Message us')}</Link>
              </div>
            ) : (
              <>
                <div className="mb-5 flex items-center gap-4">
                  <span className="book-dial h-16 w-16 shrink-0 text-[26px]">{daySlots.length}</span>
                  <div>
                    <h2 className="text-[16px] font-semibold">{fmtDay(day, lang)}</h2>
                    <p className="text-[13px] text-[var(--book-dim)]">{tx('الأوقات المتاحة، بتوقيت السعودية', 'Open times, Saudi time')}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {daySlots.map((s) => (
                    <button key={s} type="button" aria-pressed={s === slot} onClick={() => selectSlot(s)} className="book-slot">
                      {fmtTime(s, lang)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Confirm */}
          <div className="border-t border-[var(--book-line)] p-5 md:col-span-2 md:p-8">
            {sent ? (
              <div role="status" className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1 basis-72">
                  <div className="text-[16px] font-semibold">{fmtDay(riyadhDay(sent.at), lang)}، {fmtTime(sent.at, lang)}</div>
                  <p className="mt-1 text-[13.5px] leading-6 text-[var(--book-dim)]">
                    {sent.result === null
                      ? tx('أرسل الرسالة الجاهزة في واتساب.', 'Send the message waiting in WhatsApp.')
                      : sent.result === 'ok'
                        ? tx(`حجزنا لك هذا الوقت مؤقتًا لمدة ${HOLD_HOURS} ساعة أو حتى بدء الموعد. أرسل الرسالة الجاهزة في واتساب لنؤكده لك.`, `We’re keeping this time for you for ${HOLD_HOURS} hours, or until it starts. Send the message waiting in WhatsApp so we can confirm it.`)
                        : sent.result === 'taken'
                          ? tx('حُجز هذا الوقت قبل لحظات. اختر وقتًا آخر، ولا ترسل الرسالة السابقة.', 'This time was just taken. Pick another, and don’t send the earlier message.')
                          : tx('لم نتمكن من حجز الوقت مؤقتًا، وقد يحجزه غيرك. أرسل الرسالة الجاهزة في واتساب لنؤكده لك.', 'We couldn’t keep this time, so someone else may take it. Send the message waiting in WhatsApp so we can confirm it.')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {sent.result !== 'taken' && (
                    <a href={whatsappHref(sent.at)} target="_blank" rel="noreferrer" className="book-slot inline-flex min-h-12 items-center gap-2 px-7 text-[15px] no-underline">
                      <WhatsAppGlyph /> {tx('افتح واتساب مجددًا', 'Open WhatsApp again')}
                    </a>
                  )}
                  <button type="button" onClick={() => selectSlot(null)} className="px-3 py-2 text-[13.5px] text-[var(--book-dim)] underline-offset-2 hover:underline">
                    {tx('اختيار وقت آخر', 'Pick another time')}
                  </button>
                </div>
              </div>
            ) : !slot ? (
              <p className="text-center text-[14.5px] text-[var(--book-dim)]">{notice || tx('اختر وقتًا لإكمال الحجز.', 'Pick a time to continue.')}</p>
            ) : !session || !profile ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[16px] font-semibold">{fmtDay(riyadhDay(slot), lang)}، {fmtTime(slot, lang)}</div>
                  <p className="mt-1 text-[13.5px] text-[var(--book-dim)]">{tx('سجّل دخولك لتأكيد الموعد، فالاجتماع يُعقد داخل حسابك.', 'Sign in to confirm. The meeting takes place inside your account.')}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={loginTo} className={buttonClasses('gold', 'lg')}>{tx('تسجيل الدخول', 'Log in')}</Link>
                  <Link to={registerTo} className="book-slot inline-flex min-h-12 items-center px-7 text-[15px] no-underline">{tx('حساب جديد', 'New account')}</Link>
                  {whatsapp && (
                    <a href={whatsappHref(slot)} target="_blank" rel="noreferrer" onClick={() => sendOnWhatsapp(slot)} className="book-slot inline-flex min-h-12 items-center gap-2 px-7 text-[15px] no-underline">
                      <WhatsAppGlyph /> {tx('أكمل دون تسجيل', 'Continue without an account')}
                    </a>
                  )}
                </div>
                {whatsapp && (
                  <p className="basis-full text-[13px] leading-6 text-[var(--book-dim)]">
                    {tx(`«أكمل دون تسجيل» يحجز لك الوقت مؤقتًا لمدة ${HOLD_HOURS} ساعة، ويفتح واتساب برسالة جاهزة. أرسلها لنا لنؤكد موعدك.`, `“Continue without an account” keeps the time for ${HOLD_HOURS} hours and opens WhatsApp with a message ready. Send it to us and we’ll confirm.`)}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={submit} className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
                <div>
                  <label htmlFor="book-topic" className="mb-2 block text-[14px] font-semibold">{tx('ما موضوع الاستشارة؟', 'What would you like to discuss?')}</label>
                  <textarea
                    id="book-topic"
                    value={topic}
                    onChange={(e) => {
                      setTopic(e.target.value)
                      setNotice('')
                    }}
                    maxLength={500}
                    rows={2}
                    placeholder={tx('مثال: أحتاج مساعدة في اختيار التحليل الإحصائي لرسالتي', 'e.g. I need help choosing the statistical analysis for my thesis')}
                    className="book-field w-full resize-y px-4 py-3 text-[14.5px]"
                  />
                </div>
                <div className="flex flex-col gap-2 md:items-end">
                  <div className="text-[14.5px] font-semibold">{fmtDay(riyadhDay(slot), lang)}، {fmtTime(slot, lang)}</div>
                  <Button type="submit" variant="gold" size="lg" loading={book.isPending}>{tx('احجز الموعد', 'Book it')}</Button>
                </div>
                {notice && <div role="alert" className="text-[13.5px] text-[var(--book-err)] md:col-span-2">{notice}</div>}
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
