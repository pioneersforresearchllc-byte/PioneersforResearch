// Attendance of the student and the trainer at every class, workshop and
// consultation (migration 0103). Entering through the site is recorded here;
// the statuses are worked out on the server. Before the migration runs,
// recording does nothing and the report is empty.
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export type AttendanceStatus = 'present' | 'absent' | null

export interface AttendancePerson {
  /** null: the admins, when no trainer is assigned. */
  id: string | null
  name: string | null
  side: 'student' | 'trainer'
  status: AttendanceStatus
}

export interface AttendanceReport {
  session_id: string
  kind: 'class' | 'service' | 'workshop' | 'appointment'
  title: string
  context: string | null
  starts_at: string
  trainer: AttendanceStatus
  /** The reader's own status, when they are a student of the session. */
  me: AttendanceStatus
  /** Staff only (null for students). */
  students_present: number | null
  students_absent: number | null
  people: AttendancePerson[] | null
}

/** Records that the signed-in person entered a session. Never throws, so it
 * can't get in the way of joining. `keepalive` lets the request finish when a
 * phone switches to the meeting app. */
export async function recordEntry(sessionId: string): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession()
    if (!data.session) return
    await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/record_session_entry`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${data.session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_session: sessionId }),
    })
  } catch {
    // An admin can still correct the attendance by hand.
  }
}

/** Props for an external meeting link, covering the middle-click too. */
export const entryLink = (sessionId: string) => ({
  onClick: () => void recordEntry(sessionId),
  onAuxClick: (e: { button: number }) => {
    if (e.button === 1) void recordEntry(sessionId)
  },
})

const KEY = 'session-attendance'

async function getReport(ids: string[] | null): Promise<AttendanceReport[]> {
  const { data, error } = await supabase.rpc('session_attendance_report', { p_ids: ids })
  if (error?.code === 'PGRST202') return [] // migration 0103 not applied yet
  if (error) throw error
  return (data ?? []) as AttendanceReport[]
}

/** Attendance of these sessions, by session id. */
export function useAttendance(ids: string[]): Map<string, AttendanceReport> {
  const { data } = useQuery({
    queryKey: [KEY, [...ids].sort().join()],
    enabled: ids.length > 0,
    queryFn: () => getReport(ids),
    refetchInterval: 60_000,
  })
  return new Map((data ?? []).map((r) => [r.session_id, r]))
}

/** Everything that started in the last 60 days, newest first. */
export const useRecentAttendance = () => useQuery({ queryKey: [KEY, 'recent'], queryFn: () => getReport(null), refetchInterval: 60_000 })

export const ATTENDANCE_KEY = [KEY]

/** Correct one person by hand. */
export async function correctAttendance(sessionId: string, userId: string | null, present: boolean): Promise<void> {
  const { data, error } = await supabase.rpc('correct_session_attendance', { p_session: sessionId, p_user: userId, p_present: present })
  if (error) throw error
  if (data !== true) throw new Error('not saved')
}
