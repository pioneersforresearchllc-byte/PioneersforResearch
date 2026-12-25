import { supabase } from '@/lib/supabase'
import { riyadhDay } from '@/lib/appointments'
import { sessionStartMs, SESSION_GRACE_MS, type ServiceSession } from '@/lib/serviceWorkspace'
import type { CourseSession } from '@/lib/courses'

/** Classes shown in "My schedule". They stay in their own pages too; this only
 * reads them. RLS decides the rows: a student's courses and requests, a
 * trainer's, or everything for the admin. */
export type AgendaLecture = CourseSession & { course: { title: string } | null }
export type AgendaServiceSession = ServiceSession & {
  request: { subject: string; user_id: string | null; status: string } | null
}

/** A class stays listed until its join window closes (3 hours after the start).
 * One with a day but no time yet stays listed through that day. */
function notOver(s: { session_date: string | null; session_time: string | null }): boolean {
  const start = sessionStartMs(s)
  if (start !== null) return Date.now() < start + SESSION_GRACE_MS
  return !!s.session_date && s.session_date >= riyadhDay(Date.now())
}

// Late classes can still be running after midnight, so reads start a day back.
const fromDay = () => riyadhDay(Date.now() - 24 * 3_600_000)

export async function listUpcomingLectures(): Promise<AgendaLecture[]> {
  const { data, error } = await supabase
    .from('course_sessions')
    .select('*, course:courses(title)')
    .gte('session_date', fromDay())
    .order('session_date')
  if (error) throw error
  return ((data ?? []) as unknown as AgendaLecture[]).filter(notOver)
}

export async function listUpcomingServiceSessions(): Promise<AgendaServiceSession[]> {
  const { data, error } = await supabase
    .from('service_sessions')
    .select('*, request:service_requests(subject, user_id, status)')
    .gte('session_date', fromDay())
    .order('session_date')
  if (error) throw error
  return ((data ?? []) as unknown as AgendaServiceSession[]).filter((s) => s.request?.status !== 'cancelled' && notOver(s))
}
