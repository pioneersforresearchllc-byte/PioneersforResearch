import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { fmtDay, fmtTime, riyadhDay } from '@/lib/appointments'
import { ATTENDANCE_KEY, correctAttendance, useRecentAttendance, type AttendancePerson, type AttendanceReport, type AttendanceStatus } from '@/lib/attendance'
import { ErrorState } from '@/components/EmptyState'
import { LoadingState } from '@/components/LoadingState'

const TONE = { present: 'bg-success/10 text-success', absent: 'bg-error-bg text-error' }
const chip = 'inline-flex rounded-full px-2.5 py-1 text-[11.5px] font-bold'

/** Nobody came: neither the trainer nor any student. */
function allAbsent(r: AttendanceReport): boolean {
  if (r.trainer !== 'absent') return false
  return r.people ? r.students_present === 0 && !!r.students_absent : r.me === 'absent'
}

const hasStatus = (r: AttendanceReport) => !!(r.trainer || r.me || r.students_present || r.students_absent)

/** Who attended a session: «الطالب: حضر» «المدرب: غياب», or one «غياب» when
 * nobody came. Admins and trainers can open the names and correct them. */
export function SessionAttendance({ report: r }: { report?: AttendanceReport }) {
  const { profile } = useAuth()
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const fix = useMutation({
    mutationFn: (v: { person: AttendancePerson; present: boolean }) => correctAttendance(r!.session_id, v.person.id, v.present),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ATTENDANCE_KEY })
      // Course marks are also shown in the attendance panel and reports.
      void qc.invalidateQueries({ queryKey: ['attendance'] })
      void qc.invalidateQueries({ queryKey: ['trainee-report'] })
    },
  })
  if (!r) return null
  const students = r.people?.filter((p) => p.side === 'student') ?? []
  const word = (s: 'present' | 'absent') => (s === 'present' ? (ar ? 'حضر' : 'attended') : ar ? 'غياب' : 'absent')
  const one = (label: string, s: AttendanceStatus) => s && <span className={`${chip} ${TONE[s]}`}>{label}: {word(s)}</span>
  const student = ar ? 'الطالب' : 'Student'
  const canFix = (p: AttendancePerson) => profile?.role === 'owner' || (p.side === 'student' && p.id !== profile?.id)
  const started = new Date(r.starts_at).getTime() <= Date.now()
  if (!hasStatus(r) && !(r.people && started)) return null

  return (
    <div className="mt-2 basis-full">
      <div className="flex flex-wrap items-center gap-1.5">
        {allAbsent(r) ? (
          <span className={`${chip} ${TONE.absent}`}>{ar ? 'غياب' : 'Absent'}</span>
        ) : (
          <>
            {!r.people ? (
              one(student, r.me)
            ) : students.length === 1 ? (
              one(student, students[0].status)
            ) : (
              <>
                {!!r.students_present && <span className={`${chip} ${TONE.present}`}>{ar ? `الطلاب الحاضرون: ${r.students_present}` : `Students attended: ${r.students_present}`}</span>}
                {!!r.students_absent && <span className={`${chip} ${TONE.absent}`}>{ar ? `الطلاب الغائبون: ${r.students_absent}` : `Students absent: ${r.students_absent}`}</span>}
              </>
            )}
            {one(ar ? 'المدرب' : 'Trainer', r.trainer)}
          </>
        )}
        {r.people && started && (
          <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="px-1.5 py-1 text-[12px] font-semibold text-accent">
            {open ? (ar ? 'إخفاء الأسماء' : 'Hide names') : ar ? 'الأسماء والتصحيح' : 'Names and corrections'}
          </button>
        )}
      </div>
      {open && r.people && (
        <ul className="mt-2 flex flex-col divide-y divide-border rounded-lg border border-border bg-white px-3">
          {r.people.map((p) => (
            <li key={p.id ?? 'admins'} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13px] text-navy">
              <span className="min-w-0 break-words">
                {p.name ?? (ar ? 'الإدارة' : 'The admins')} <span className="text-muted">({p.side === 'trainer' ? (ar ? 'المدرب' : 'trainer') : ar ? 'طالب' : 'student'})</span>
              </span>
              <span className="flex gap-1.5">
                {(['present', 'absent'] as const).map((s) =>
                  canFix(p) ? (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={p.status === s}
                      disabled={fix.isPending}
                      onClick={() => p.status !== s && fix.mutate({ person: p, present: s === 'present' })}
                      className={`rounded-md border px-3 py-1 text-[12px] font-semibold disabled:opacity-50 ${p.status === s ? `border-current ${TONE[s]}` : 'border-border bg-white text-muted hover:border-navy/40'}`}
                    >
                      {word(s)}
                    </button>
                  ) : (
                    p.status === s && <span key={s} className={`${chip} ${TONE[s]}`}>{word(s)}</span>
                  ),
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {fix.isError && <p role="alert" className="mt-1.5 text-[12.5px] text-error">{ar ? 'تعذّر حفظ التصحيح، حاول مجددًا.' : 'Could not save the correction. Please try again.'}</p>}
    </div>
  )
}

const KIND = {
  class: ['محاضرة', 'Lecture'],
  service: ['حصة', 'Class'],
  workshop: ['ورشة مباشرة', 'Live workshop'],
  appointment: ['استشارة', 'Consultation'],
} as const

/** Classes, workshops and consultations of the last 60 days with attendance. */
export function PastSessions() {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const q = useRecentAttendance()
  if (q.isLoading) return <LoadingState />
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />
  const rows = q.data ?? []
  if (rows.length === 0) return <p className="text-[13px] text-muted">{ar ? 'لا توجد محاضرات أو مواعيد سابقة.' : 'No past classes or meetings.'}</p>
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.session_id} className="rounded-xl border border-border bg-white p-4">
          <div className="text-[12.5px] text-muted">
            {ar ? KIND[r.kind][0] : KIND[r.kind][1]} · {fmtDay(riyadhDay(r.starts_at), lang)}{ar ? '، ' : ', '}{fmtTime(r.starts_at, lang)}
          </div>
          <div className="mt-0.5 break-words text-[14.5px] font-semibold text-navy">{r.title}</div>
          {r.context && <div className="line-clamp-2 break-words text-[13px] text-muted">{r.context}</div>}
          <SessionAttendance report={r} />
        </li>
      ))}
    </ul>
  )
}
