// One list of everything with a time: course lectures, service sessions, live
// workshops and consultation bookings, grouped by day in Saudi time.
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { listUpcomingLectures, listUpcomingServiceSessions, type AgendaServiceSession } from '@/lib/agenda'
import { canJoinAppointment, fmtDay, fmtTime, riyadhDay, type Appointment, type AppointmentHold, type AssignedAppointment } from '@/lib/appointments'
import { cancelSeat, canJoinNow, JOIN_WINDOW_MIN, listMySignups, listOpenWorkshops, workshopStartMs, type GroupSession } from '@/lib/groupSessions'
import { entryLink } from '@/lib/attendance'
import { sessionPhase, sessionStartMs } from '@/lib/serviceWorkspace'
import { EmptyState, ErrorState } from '@/components/EmptyState'
import { LoadingState } from '@/components/LoadingState'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Icon, type IconName } from '@/components/ui/Icon'

type Kind = 'class' | 'workshop' | 'appointment'
type Role = 'student' | 'teacher' | 'owner'

interface Entry {
  key: string
  kind: Kind
  day: string
  /** null: the day is known but the time is not set yet. */
  at: number | null
  title: string
  detail?: string | null
  note?: string
  live?: boolean
  actions: ReactNode
}

const KIND: Record<Kind, { ar: string; en: string; plAr: string; plEn: string; icon: IconName }> = {
  class: { ar: 'حصة', en: 'Class', plAr: 'الحصص', plEn: 'Classes', icon: 'book' },
  workshop: { ar: 'ورشة مباشرة', en: 'Live workshop', plAr: 'الورش', plEn: 'Workshops', icon: 'video' },
  appointment: { ar: 'استشارة', en: 'Consultation', plAr: 'الاستشارات', plEn: 'Consultations', icon: 'calendar' },
}

/** A workshop whose join window has passed is over even if nobody ended it. */
const workshopNotOver = (w: GroupSession) => workshopStartMs(w) > Date.now() || canJoinNow(w)

export function useWorkshops() {
  const { profile } = useAuth()
  const qc = useQueryClient()
  const open = useQuery({ queryKey: ['workshops-open'], queryFn: listOpenWorkshops, refetchInterval: 60_000 })
  const signups = useQuery({ queryKey: ['workshops-mine', profile?.id], enabled: !!profile, queryFn: listMySignups })
  const all = (open.data ?? []).filter(workshopNotOver)
  const isMine = (w: GroupSession) => profile?.role === 'owner' || w.host_id === profile?.id || !!signups.data?.has(w.id)
  return {
    isLoading: open.isLoading || signups.isLoading,
    isError: open.isError,
    mine: all.filter(isMine),
    available: all.filter((w) => !isMine(w)),
    refresh: () => {
      void qc.invalidateQueries({ queryKey: ['workshops-open'] })
      void qc.invalidateQueries({ queryKey: ['workshops-mine'] })
    },
  }
}

function EntryRow({ e }: { e: Entry }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const k = KIND[e.kind]
  return (
    <li className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border bg-white p-4 ${e.live ? 'border-success/50' : 'border-border'}`}>
      <div className="min-w-0 flex-1 basis-64">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-[15px] font-bold text-navy">{e.at === null ? (ar ? 'الوقت لم يُحدد' : 'Time not set') : fmtTime(e.at, lang)}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-bg-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-accent">
            <Icon name={k.icon} size={12} /> {ar ? k.ar : k.en}
          </span>
          {e.live && <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-[11.5px] font-bold text-success">{ar ? 'جارية الآن' : 'Live now'}</span>}
        </div>
        <div className="mt-1 break-words text-[14.5px] font-semibold text-navy">{e.title}</div>
        {e.detail && <p className="mt-0.5 whitespace-pre-line break-words text-[13px] leading-6 text-muted">{e.detail}</p>}
        {e.note && <p className="mt-0.5 text-[12.5px] text-muted">{e.note}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{e.actions}</div>
    </li>
  )
}

/**
 * `appointments` come from the page, because clients and the admin read them
 * differently; `appointmentActions` adds the page's own buttons to each one.
 */
export function Agenda({
  role,
  appointments,
  appointmentActions,
  assigned,
  holds,
  holdActions,
  empty,
}: {
  role: Role
  appointments: { data?: Appointment[]; isLoading: boolean; isError: boolean; refetch: () => unknown }
  appointmentActions: (a: Appointment) => ReactNode
  /** Trainer: consultations handed to them, which they host. */
  assigned?: { data?: AssignedAppointment[]; isLoading: boolean; isError: boolean; refetch: () => unknown }
  /** Admin: times kept without an account booking. */
  holds?: { data?: AppointmentHold[]; isLoading: boolean; isError: boolean; refetch: () => unknown }
  holdActions?: (h: AppointmentHold) => ReactNode
  empty?: ReactNode
}) {
  const { profile } = useAuth()
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const navigate = useNavigate()
  const [only, setOnly] = useState<Kind | null>(null)
  const lectures = useQuery({ queryKey: ['agenda-lectures', profile?.id], enabled: !!profile, queryFn: listUpcomingLectures, refetchInterval: 60_000 })
  const services = useQuery({ queryKey: ['agenda-services', profile?.id], enabled: !!profile, queryFn: listUpcomingServiceSessions, refetchInterval: 60_000 })
  const workshops = useWorkshops()
  const leave = useMutation({ mutationFn: cancelSeat, onSettled: workshops.refresh })

  if (lectures.isLoading || services.isLoading || workshops.isLoading || appointments.isLoading || assigned?.isLoading || holds?.isLoading) return <LoadingState />

  const opens = ar ? `يفتح الدخول قبل الموعد بـ${JOIN_WINDOW_MIN} دقيقة` : `Opens ${JOIN_WINDOW_MIN} minutes before the start`
  const enter = ar ? 'دخول' : 'Join'
  const external = (href: string, sessionId: string) => (
    <a href={href} {...entryLink(sessionId)} target="_blank" rel="noreferrer" className={buttonClasses('gold', 'md')}>
      <Icon name="video" /> {enter}
    </a>
  )
  const page = (to: string, label: string) => (
    <Link to={to} className={buttonClasses('outline', 'md')}>
      {label}
    </Link>
  )
  const servicePage = (s: AgendaServiceSession) => {
    if (role === 'owner') return '/owner/service-requests'
    if (role === 'teacher' && s.request?.user_id !== profile?.id) return '/teacher/assigned'
    return `/${role}/requests?open=${s.request_id}`
  }

  const consultation = (a: AssignedAppointment, hosting: boolean, actions?: ReactNode): Entry => {
    const joinable = canJoinAppointment(a)
    return {
      key: `a-${a.id}`,
      kind: 'appointment',
      day: riyadhDay(a.starts_at),
      at: new Date(a.starts_at).getTime(),
      title: hosting ? a.client_name : ar ? 'استشارة مع بايونيرز' : 'Consultation with Pioneers',
      detail: a.topic,
      note: joinable ? undefined : opens,
      actions: (
        <>
          <Button variant="gold" disabled={!joinable} onClick={() => navigate(`/group-call/${a.session_id}`)}>
            <Icon name="video" /> {ar ? 'دخول الاجتماع' : 'Join meeting'}
          </Button>
          {actions}
        </>
      ),
    }
  }

  const entries: Entry[] = [
    ...(lectures.data ?? []).map((s): Entry => {
      const at = sessionStartMs(s)
      return {
        key: `c-${s.id}`,
        kind: 'class',
        day: s.session_date,
        at,
        title: s.title,
        detail: s.course?.title,
        note: s.link ? undefined : ar ? 'لم يُضف رابط المحاضرة بعد' : 'The lecture link is not added yet',
        live: at !== null && Date.now() >= at,
        actions: (
          <>
            {s.link && external(s.link, s.id)}
            {page(`/${role}/courses/${s.course_id}`, ar ? 'صفحة الدورة' : 'Course page')}
          </>
        ),
      }
    }),
    ...(services.data ?? []).map((s): Entry => {
      const phase = sessionPhase(s)
      const canEnter = phase !== 'upcoming' && (s.is_video || !!s.link?.trim())
      return {
        key: `s-${s.id}`,
        kind: 'class',
        day: s.session_date!,
        at: sessionStartMs(s),
        title: s.title,
        detail: s.request?.subject,
        note: phase === 'upcoming' ? opens : canEnter ? undefined : ar ? 'لم يُضف رابط الحصة بعد' : 'The session link is not added yet',
        live: phase === 'live',
        actions: (
          <>
            {canEnter &&
              (s.is_video ? (
                <Button variant="gold" onClick={() => navigate(`/call/${s.id}`)}>
                  <Icon name="video" /> {enter}
                </Button>
              ) : (
                external(s.link!, s.id)
              ))}
            {page(servicePage(s), ar ? 'صفحة الطلب' : 'Request page')}
          </>
        ),
      }
    }),
    ...workshops.mine.map((w): Entry => {
      const host = role === 'owner' || w.host_id === profile?.id
      const joinable = host || canJoinNow(w)
      return {
        key: `w-${w.id}`,
        kind: 'workshop',
        day: riyadhDay(w.scheduled_at),
        at: workshopStartMs(w),
        title: w.title,
        detail: w.description,
        note: joinable ? undefined : opens,
        live: w.status === 'live',
        actions: (
          <>
            <Button variant="gold" disabled={!joinable} onClick={() => navigate(`/group-call/${w.id}`)}>
              <Icon name="video" /> {host ? (ar ? 'دخول كمضيف' : 'Join as host') : ar ? 'دخول الورشة' : 'Enter workshop'}
            </Button>
            {role === 'owner' && page('/owner/appointments?tab=workshops', ar ? 'إدارة' : 'Manage')}
            {!host && !w.is_private && (
              <button
                type="button"
                disabled={leave.isPending}
                onClick={() => {
                  if (window.confirm(ar ? 'هل تريد إلغاء حجز مقعدك في هذه الورشة؟' : 'Cancel your seat in this workshop?')) leave.mutate(w.id)
                }}
                className="px-2 py-2 text-[13px] text-muted hover:text-error"
              >
                {ar ? 'إلغاء الحجز' : 'Cancel seat'}
              </button>
            )}
          </>
        ),
      }
    }),
    ...(appointments.data ?? []).map((a) => consultation(a, role === 'owner', appointmentActions(a))),
    ...(assigned?.data ?? []).map((a) => consultation(a, true)),
    ...(holds?.data ?? []).map((h): Entry => ({
      key: `h-${h.id}`,
      kind: 'appointment',
      day: riyadhDay(h.starts_at),
      at: new Date(h.starts_at).getTime(),
      title: h.name || (h.source === 'whatsapp' ? (ar ? 'طلب عبر واتساب' : 'WhatsApp request') : ar ? 'وقت محجوز يدويًا' : 'Kept by hand'),
      detail: h.expires_at
        ? ar
          ? `حجز مؤقت حتى ${fmtDay(riyadhDay(h.expires_at), lang)}، ${fmtTime(h.expires_at, lang)}. أكّده بعد وصول رسالة العميل، وإلا يعود الوقت متاحًا.`
          : `Kept until ${fmtDay(riyadhDay(h.expires_at), lang)}, ${fmtTime(h.expires_at, lang)}. Confirm it once the client’s message arrives, or the time opens again.`
        : ar
          ? 'مؤكد خارج الموقع، بدون غرفة اجتماع في المنصة.'
          : 'Confirmed outside the site, with no meeting room on the platform.',
      actions: holdActions?.(h),
    })),
  ]

  const kinds = (Object.keys(KIND) as Kind[]).filter((k) => entries.some((e) => e.kind === k))
  const filter = only && kinds.includes(only) ? only : null
  const shown = entries
    .filter((e) => !filter || e.kind === filter)
    .sort((a, b) => a.day.localeCompare(b.day) || (a.at ?? Number.MAX_SAFE_INTEGER) - (b.at ?? Number.MAX_SAFE_INTEGER))
  const days = [...new Set(shown.map((e) => e.day))]
  const today = riyadhDay(Date.now())
  const tomorrow = riyadhDay(Date.now() + 24 * 3_600_000)
  const dayTitle = (d: string) => (d === today ? `${ar ? 'اليوم، ' : 'Today, '}${fmtDay(d, lang)}` : d === tomorrow ? `${ar ? 'غدًا، ' : 'Tomorrow, '}${fmtDay(d, lang)}` : fmtDay(d, lang))
  const failed = lectures.isError || services.isError || workshops.isError || appointments.isError || !!assigned?.isError || !!holds?.isError

  return (
    <div>
      {failed && (
        <ErrorState
          message={ar ? 'تعذّر تحميل بعض المواعيد، فقد تكون القائمة ناقصة.' : 'Some items could not be loaded, so this list may be incomplete.'}
          onRetry={() => {
            void lectures.refetch()
            void services.refetch()
            workshops.refresh()
            void appointments.refetch()
            void assigned?.refetch()
            void holds?.refetch()
          }}
        />
      )}
      {leave.isError && <p role="alert" className="mb-3 text-[13px] text-error">{ar ? 'تعذّر الإلغاء، حاول مجددًا.' : 'Could not cancel. Please try again.'}</p>}

      {kinds.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {([null, ...kinds] as (Kind | null)[]).map((k) => (
            <button
              key={k ?? 'all'}
              type="button"
              aria-pressed={filter === k}
              onClick={() => setOnly(k)}
              className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold ${filter === k ? 'border-accent text-accent' : 'border-border text-muted hover:text-navy'}`}
            >
              {k === null ? (ar ? 'الكل' : 'All') : ar ? KIND[k].plAr : KIND[k].plEn} ({k === null ? entries.length : entries.filter((e) => e.kind === k).length})
            </button>
          ))}
        </div>
      )}

      {entries.length === 0 && !failed && (empty ?? <EmptyState title={ar ? 'لا توجد مواعيد قادمة' : 'Nothing coming up'} />)}
      {days.map((d) => (
        <section key={d} className="mb-5">
          <h2 className="mb-2 text-[14px] font-bold text-navy">{dayTitle(d)}</h2>
          <ul className="flex flex-col gap-2.5">
            {shown.filter((e) => e.day === d).map((e) => (
              <EntryRow key={e.key} e={e} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
