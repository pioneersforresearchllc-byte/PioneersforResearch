import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { Agenda, useWorkshops } from '@/components/Agenda'
import { PastSessions } from '@/components/SessionAttendance'
import { EmptyState } from '@/components/EmptyState'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cancelAppointment, fmtDay, fmtTime, listAssignedAppointments, listMyAppointments, riyadhDay } from '@/lib/appointments'
import { reserveSeat, type GroupSession, type SignupResult } from '@/lib/groupSessions'

/** A public workshop this person has not reserved yet. */
function OpenWorkshop({ ws, onChanged }: { ws: GroupSession; onChanged: () => void }) {
  const { t, lang } = useLanguage()
  const ar = lang === 'ar'
  const seatsLeft = Math.max(0, ws.capacity - ws.seats_taken)
  const reserve = useMutation({ mutationFn: () => reserveSeat(ws.id), onSettled: onChanged })
  const res: SignupResult | undefined = reserve.data
  const problem = reserve.isError || (res && res !== 'ok' && res !== 'already')
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-white p-4">
      <div className="min-w-0 flex-1 basis-64">
        <div className="break-words text-[15px] font-bold text-navy">{ws.title}</div>
        {ws.description && <p className="mt-0.5 whitespace-pre-line break-words text-[13px] leading-6 text-muted">{ws.description}</p>}
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-navy">
          <span className="inline-flex items-center gap-1"><Icon name="calendar" />{fmtDay(riyadhDay(ws.scheduled_at), lang)}{ar ? '، ' : ', '}{fmtTime(ws.scheduled_at, lang)}</span>
          <span className="inline-flex items-center gap-1"><Icon name="clock" />{t('workshops.minutes', { n: String(ws.duration_min) })}</span>
          <span className={`inline-flex items-center gap-1 ${seatsLeft ? 'text-success' : 'text-error'}`}><Icon name="users" />{t('workshops.seatsLeft', { n: String(seatsLeft), cap: String(ws.capacity) })}</span>
        </div>
        {problem && (
          <p role="alert" className="mt-1.5 text-[12.5px] text-error">
            {res === 'full' ? t('workshops.full') : ar ? 'تعذّر الحجز، حاول مجددًا.' : 'Could not reserve. Please try again.'}
          </p>
        )}
      </div>
      {seatsLeft > 0 ? (
        <button type="button" disabled={reserve.isPending} onClick={() => reserve.mutate()} className={buttonClasses('primary', 'md', reserve.isPending ? 'opacity-60' : '')}>
          {t('workshops.reserve')}
        </button>
      ) : (
        <span className="rounded-lg bg-bg-soft px-3.5 py-2 text-[12.5px] font-semibold text-muted">{t('workshops.full')}</span>
      )}
    </li>
  )
}

/** Students and trainers: everything coming up, plus workshops to reserve. */
export function MySchedulePage() {
  const { profile } = useAuth()
  const { t, lang } = useLanguage()
  const ar = lang === 'ar'
  const qc = useQueryClient()
  const role = profile?.role === 'teacher' ? 'teacher' : 'student'
  const mine = useQuery({ queryKey: ['my-appointments', profile?.id], enabled: !!profile, queryFn: () => listMyAppointments(profile!.id), refetchInterval: 60_000 })
  const assigned = useQuery({ queryKey: ['assigned-appointments', profile?.id], enabled: role === 'teacher', queryFn: listAssignedAppointments, refetchInterval: 60_000 })
  const cancel = useMutation({
    mutationFn: cancelAppointment,
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['my-appointments'] })
      void qc.invalidateQueries({ queryKey: ['open-slots'] })
    },
  })
  const { available, refresh } = useWorkshops()
  const book = (
    <Link to="/book" className={buttonClasses('outline', 'md')}>
      <Icon name="calendar" /> {t('book.cta')}
    </Link>
  )

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-bold text-navy">{t('tab.appointments')}</h1>
          <p className="mt-1 text-[13px] leading-6 text-muted">
            {ar ? 'حصصك وورشك المباشرة واستشاراتك القادمة، بتوقيت السعودية.' : 'Your upcoming classes, live workshops and consultations, in Saudi time.'}
          </p>
        </div>
        {book}
      </div>
      {cancel.isError && <p role="alert" className="mb-3 text-[13px] text-error">{ar ? 'تعذّر الإلغاء، حاول مجددًا.' : 'Could not cancel. Please try again.'}</p>}

      <Agenda
        role={role}
        appointments={mine}
        assigned={role === 'teacher' ? assigned : undefined}
        appointmentActions={(a) => (
          <button
            type="button"
            disabled={cancel.isPending}
            onClick={() => {
              if (window.confirm(ar ? 'هل تريد إلغاء هذا الموعد؟' : 'Cancel this appointment?')) cancel.mutate(a.id)
            }}
            className="px-2 py-2 text-[13px] text-muted hover:text-error"
          >
            {ar ? 'إلغاء الموعد' : 'Cancel'}
          </button>
        )}
        empty={
          <EmptyState
            title={ar ? 'لا توجد مواعيد قادمة' : 'Nothing coming up'}
            description={ar ? 'تظهر هنا حصصك وورشك واستشاراتك فور جدولتها.' : 'Your classes, workshops and consultations appear here once scheduled.'}
          />
        }
      />

      {available.length > 0 && (
        <section className="mt-8">
          <h2 className="font-heading mb-3 text-[16px] font-bold text-navy">{ar ? 'ورش مباشرة يمكنك حجز مقعد فيها' : 'Live workshops you can join'}</h2>
          <ul className="flex flex-col gap-2.5">
            {available.map((w) => (
              <OpenWorkshop key={w.id} ws={w} onChanged={refresh} />
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-heading mb-3 text-[16px] font-bold text-navy">{ar ? 'المواعيد السابقة والحضور' : 'Past sessions and attendance'}</h2>
        <PastSessions />
      </section>
    </div>
  )
}
