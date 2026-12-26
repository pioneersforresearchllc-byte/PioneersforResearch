import { supabase } from '@/lib/supabase'
import { isPrivatePath, pushTagEvent } from '@/lib/googleTag'
import { channelOf, leadChannel, visitChannel, visitKey, type Channel } from '@/lib/attribution'

/**
 * Marketing counters for the owner's "Ad results" page. The site adds one to a
 * daily total per channel (migrations 0098 and 0100); no visitor is identified.
 * Quotes, messages and service requests are not counted here: the page reads
 * them from the real records.
 */
export type MarketingEvent = 'visit' | 'whatsapp_click' | 'sign_up' | 'booking'

const DASHBOARD = /^\/(owner|student|teacher|institution)(\/|$)/
const VISIT_KEY = 'pioneers.visit'

function log(event: MarketingEvent, channel: Channel) {
  // Fire and forget: counting must never affect the visitor.
  void supabase.rpc('log_marketing_event', { p_event: event, p_channel: channel }).then(undefined, () => undefined)
}

export function trackSignUp() {
  log('sign_up', leadChannel())
  pushTagEvent('sign_up')
}

/** A consultation booked on /book. */
export function trackBooking() {
  log('booking', leadChannel())
  pushTagEvent('generate_lead')
}

/** Call once on app start, after captureLeadSource(). */
export function startMarketingCounters() {
  if (navigator.webdriver) return
  try {
    if (!DASHBOARD.test(window.location.pathname)) {
      const key = visitKey()
      const seen = sessionStorage.getItem(VISIT_KEY)
      if (!seen || (key !== '1' && key !== seen)) {
        sessionStorage.setItem(VISIT_KEY, key)
        log('visit', visitChannel())
      }
    }
  } catch {
    // storage blocked: the visit isn't counted
  }
  // Every WhatsApp link to the company number on the public pages.
  document.addEventListener(
    'click',
    (e) => {
      const link = e.target instanceof Element ? e.target.closest('a') : null
      if (!link || !/^https:\/\/wa\.me\/\d/.test(link.href) || DASHBOARD.test(window.location.pathname)) return
      log('whatsapp_click', leadChannel())
      if (!isPrivatePath(window.location.pathname)) pushTagEvent('whatsapp_click')
    },
    { capture: true },
  )
}

// ── Owner page ───────────────────────────────────────────────────────────
export type LeadChannel = Channel | 'unknown'

export interface Lead {
  id: string
  kind: 'quote' | 'message' | 'request'
  name: string
  detail: string
  created_at: string
  channel: LeadChannel
}

export interface DailyCount {
  day: string
  channel: Channel
  event: MarketingEvent
  total: number
}

/** null = migration 0098 has not been run yet. */
export async function listDailyCounts(): Promise<DailyCount[] | null> {
  const { data, error } = await supabase.from('marketing_daily').select('day, channel, event, total').order('day', { ascending: false })
  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') return null
    throw error
  }
  return (data ?? []) as DailyCount[]
}

/** Quotes, messages and service requests, with the source saved on each one. */
export async function listLeads(): Promise<Lead[]> {
  const [msgs, reqs] = await Promise.all([
    supabase.from('contact_messages').select('id, name, message, created_at').order('created_at', { ascending: false }),
    supabase.from('service_requests').select('id, full_name, subject, custom_answers, created_at').order('created_at', { ascending: false }),
  ])
  if (msgs.error) throw msgs.error
  if (reqs.error) throw reqs.error
  const fromMessages = (msgs.data ?? []).map((m): Lead => {
    const text = String(m.message ?? '')
    const source = text.match(/^(?:المصدر|Source): (.+)$/m)?.[1]
    const quote = /^(طلب عرض سعر|Quote request)/.test(text)
    const service = text.match(/^(?:الخدمة|Service): (.+)$/m)?.[1]
    return {
      id: m.id,
      kind: quote ? 'quote' : 'message',
      name: m.name,
      detail: service ?? text.split('\n')[0].slice(0, 80),
      created_at: m.created_at,
      channel: source ? channelOf(source) : 'unknown',
    }
  })
  const fromRequests = (reqs.data ?? []).map((r): Lead => {
    const answers = (r.custom_answers ?? []) as { label: string; value: string }[]
    const source = answers.find((a) => a.label === 'مصدر الزيارة' || a.label === 'Visit source')?.value
    return { id: r.id, kind: 'request', name: r.full_name, detail: r.subject ?? '', created_at: r.created_at, channel: source ? channelOf(source) : 'unknown' }
  })
  return [...fromMessages, ...fromRequests].sort((a, b) => b.created_at.localeCompare(a.created_at))
}
