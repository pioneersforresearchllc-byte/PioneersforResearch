import { supabase } from '@/lib/supabase'
import { canJoinNow } from '@/lib/groupSessions'

/** Consultation bookings (migration 0099). The meeting runs in the private
 * one-person workshop room created with each booking (/group-call/:session). */
export const APPOINTMENT_MINUTES = 30

export interface Appointment {
  id: string
  user_id: string
  starts_at: string
  duration_min: number
  topic: string
  client_name: string
  client_phone: string | null
  status: 'booked' | 'cancelled'
  session_id: string | null
  cancelled_by_client: boolean | null
  created_at: string
  /** The trainer who hosts it (migration 0101); null: the admins. */
  assigned_to?: string | null
}

/** What a trainer sees of a booking handed to them: never the phone. */
export type AssignedAppointment = Pick<Appointment, 'id' | 'starts_at' | 'duration_min' | 'topic' | 'client_name' | 'status' | 'session_id'>

export interface ClosedDay {
  day: string
  note: string | null
}

export type BookResult = 'ok' | 'taken' | 'limit' | 'phone' | 'topic' | 'not_allowed'

const TZ = 'Asia/Riyadh'

/** Calendar day in Riyadh, as YYYY-MM-DD. */
export const riyadhDay = (at: string | number | Date) => new Date(at).toLocaleDateString('en-CA', { timeZone: TZ })

const locale = (lang: 'ar' | 'en') => (lang === 'ar' ? 'ar-u-ca-gregory-nu-latn' : 'en-US')
export const fmtTime = (at: string | number, lang: 'ar' | 'en') =>
  new Intl.DateTimeFormat(locale(lang), { hour: 'numeric', minute: '2-digit', timeZone: TZ }).format(new Date(at))
/** `day` is a plain YYYY-MM-DD; noon Riyadh keeps it on that date everywhere. */
export const fmtDay = (day: string, lang: 'ar' | 'en') =>
  new Intl.DateTimeFormat(locale(lang), { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ }).format(new Date(`${day}T12:00:00+03:00`))

/** Open start times as epoch milliseconds, earliest first. */
export async function listOpenSlots(): Promise<number[]> {
  const { data, error } = await supabase.rpc('appointment_open_slots')
  if (error) throw error
  return ((data ?? []) as string[]).map((s) => new Date(s).getTime())
}

export async function bookAppointment(at: number, topic: string): Promise<BookResult> {
  const { data, error } = await supabase.rpc('book_appointment', { p_starts_at: new Date(at).toISOString(), p_topic: topic })
  if (error) throw error
  return data as BookResult
}

export async function cancelAppointment(id: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('cancel_appointment', { p_id: id })
  if (error) throw error
  return data === true
}

/** This account's bookings that have not ended yet. */
export async function listMyAppointments(userId: string): Promise<Appointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'booked')
    .gte('starts_at', new Date(Date.now() - APPOINTMENT_MINUTES * 60_000).toISOString())
    .order('starts_at')
  if (error) throw error
  return (data ?? []) as Appointment[]
}

/** Owner: every booking, newest time first. */
export async function listAllAppointments(): Promise<Appointment[]> {
  const { data, error } = await supabase.from('appointments').select('*').order('starts_at', { ascending: false }).limit(500)
  if (error) throw error
  return (data ?? []) as Appointment[]
}

/** Trainer: upcoming bookings handed to this account. */
export async function listAssignedAppointments(): Promise<AssignedAppointment[]> {
  const { data, error } = await supabase.rpc('my_assigned_appointments')
  if (error) throw error
  return (data ?? []) as AssignedAppointment[]
}

/** Owner: hand an upcoming booking to a trainer, or back to the admins (null). */
export async function assignAppointment(id: string, trainerId: string | null): Promise<void> {
  const { data, error } = await supabase.rpc('assign_appointment', { p_id: id, p_trainer: trainerId })
  if (error) throw error
  if (data !== true) throw new Error('not assigned')
}

/** Owner: the trainer who receives new bookings automatically. */
export async function getDefaultTrainer(): Promise<string | null> {
  const { data, error } = await supabase.from('appointment_settings').select('default_trainer').maybeSingle()
  if (error) throw error
  return (data?.default_trainer as string | null) ?? null
}

export async function setDefaultTrainer(trainerId: string | null): Promise<void> {
  const { data, error } = await supabase.rpc('set_default_appointment_trainer', { p_trainer: trainerId })
  if (error) throw error
  if (data !== true) throw new Error('not saved')
}

export async function listClosedDays(): Promise<ClosedDay[]> {
  const { data, error } = await supabase.from('appointment_closed_days').select('day, note').gte('day', riyadhDay(Date.now())).order('day')
  if (error) throw error
  return (data ?? []) as ClosedDay[]
}

export async function closeDay(day: string, note: string): Promise<void> {
  const { error } = await supabase.from('appointment_closed_days').upsert({ day, note: note.trim() || null })
  if (error) throw error
}

export async function reopenDay(day: string): Promise<void> {
  const { error } = await supabase.from('appointment_closed_days').delete().eq('day', day)
  if (error) throw error
}

export const appointmentEnd = (a: AssignedAppointment) => new Date(a.starts_at).getTime() + a.duration_min * 60_000

export const canJoinAppointment = (a: AssignedAppointment) =>
  a.status === 'booked' && !!a.session_id && canJoinNow({ scheduled_at: a.starts_at, duration_min: a.duration_min, status: 'scheduled' })
