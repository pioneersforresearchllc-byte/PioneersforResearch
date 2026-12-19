// Starts a card payment through Paylink and returns the payment page URL.
//
// Body: { kind: 'course', courseId, code? } | { kind: 'invoice', invoiceId }
//     | { kind: 'consultation', consultationId }
//
// The amount is always computed here from the database, never taken from the
// browser. Nothing is granted here: paylink-confirm does that once Paylink
// itself reports the invoice as paid. Refused with 'consent_required' unless the
// payer's no-refund consent for this purchase is already in consent_events.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { guessBlocked, recordWrongGuess } from '../_shared/guessLimit.ts'

// ── Paylink API client (kept in this file so it can be pasted into the Supabase editor) ──
// Secrets: PAYLINK_ENV ('live' for real payments), PAYLINK_API_ID, PAYLINK_SECRET_KEY,
// PAYLINK_TEST_EMAILS (test mode only), SITE_URL.
const PAYLINK_LIVE = (Deno.env.get('PAYLINK_ENV') || '').trim().toLowerCase() === 'live'

const BASE = PAYLINK_LIVE ? 'https://restapi.paylink.sa' : 'https://restpilot.paylink.sa'

// Paylink publishes these keys for its test environment (developer.paylink.sa,
// "Environment setup"). They only ever reach the sandbox.
const TEST_API_ID = 'APP_ID_1123453311'
const TEST_SECRET = '0662abb5-13c7-38ab-cd12-236e58f43766'

const API_ID = Deno.env.get('PAYLINK_API_ID') || (PAYLINK_LIVE ? '' : TEST_API_ID)
const SECRET = Deno.env.get('PAYLINK_SECRET_KEY') || (PAYLINK_LIVE ? '' : TEST_SECRET)

function paylinkConfigured(): boolean {
  return !!API_ID && !!SECRET
}

/** In test mode only the listed emails may pay (empty list = nobody). */
function paylinkTestAllowed(email: string | undefined): boolean {
  if (PAYLINK_LIVE) return true
  const allowed = (Deno.env.get('PAYLINK_TEST_EMAILS') || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return !!email && allowed.includes(email.toLowerCase())
}

let cached: { token: string; expires: number } | null = null

async function token(): Promise<string> {
  if (cached && cached.expires > Date.now()) return cached.token
  const res = await fetch(`${BASE}/api/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ apiId: API_ID, secretKey: SECRET, persistToken: false }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok || !body.id_token) throw new Error(`paylink auth failed (${res.status})`)
  // A non-persistent token lasts 30 minutes; renew a little early.
  cached = { token: body.id_token as string, expires: Date.now() + 25 * 60 * 1000 }
  return cached.token
}

async function call(path: string, init: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${await token()}`,
      ...(init.headers ?? {}),
    },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = (body && (body.detail || body.title)) || res.statusText
    throw new Error(`paylink ${path} failed (${res.status}): ${detail}`)
  }
  return body
}

interface NewInvoice {
  orderNumber: string
  amountSar: number
  title: string
  clientName: string
  clientMobile: string
  clientEmail?: string
  callBackUrl: string
  cancelUrl: string
  note?: string
}

/** Creates a Paylink invoice; returns its transaction number and payment page. */
const CARD_BRANDS = (Deno.env.get('PAYLINK_CARD_BRANDS') || 'mada')
  .split(',')
  .map((b) => b.trim())
  .filter(Boolean)

async function addInvoice(inv: NewInvoice): Promise<{ transactionNo: string; url: string }> {
  const body = await call('/api/addInvoice', {
    method: 'POST',
    body: JSON.stringify({
      orderNumber: inv.orderNumber,
      amount: inv.amountSar,
      callBackUrl: inv.callBackUrl,
      cancelUrl: inv.cancelUrl,
      clientName: inv.clientName,
      clientMobile: inv.clientMobile,
      clientEmail: inv.clientEmail,
      currency: 'SAR',
      note: inv.note,
      products: [{ title: inv.title, price: inv.amountSar, qty: 1, isDigital: true }],
      // Payment methods offered on Paylink's page. mada only by default (lowest
      // fee); widen with the PAYLINK_CARD_BRANDS secret, e.g. "mada,visaMastercard".
      supportedCardBrands: CARD_BRANDS,
    }),
  })
  if (!body.transactionNo || !body.url) throw new Error('paylink addInvoice returned no payment url')
  return { transactionNo: String(body.transactionNo), url: String(body.url) }
}

interface InvoiceState {
  paid: boolean
  cancelled: boolean
  amountSar: number
  orderNumber: string | null
  paymentMethod: string | null
}

/** Reads an invoice straight from Paylink: the only proof of payment we trust. */
async function getInvoice(transactionNo: string): Promise<InvoiceState> {
  const body = await call(`/api/getInvoice/${encodeURIComponent(transactionNo)}`, { method: 'GET' })
  const status = String(body.orderStatus || '').toLowerCase()
  return {
    paid: status === 'paid',
    cancelled: status === 'canceled' || status === 'cancelled',
    amountSar: Number(body.amount),
    orderNumber: body.gatewayOrderRequest?.orderNumber ?? null,
    paymentMethod: body.paymentReceipt?.paymentMethod ?? null,
  }
}

/** Paylink wants a local Saudi mobile (05XXXXXXXX); we store 9665XXXXXXXX. */
function paylinkMobile(stored: string | null | undefined): string | null {
  const digits = (stored || '').replace(/\D/g, '')
  if (!digits) return null
  if (/^9665\d{8}$/.test(digits)) return '0' + digits.slice(3)
  return digits
}

function firstFromJsonDict(raw: string | undefined): string {
  if (!raw) return ''
  try {
    const values = Object.values(JSON.parse(raw)) as string[]
    return values[0] ?? ''
  } catch {
    return raw
  }
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE_KEY =
  firstFromJsonDict(Deno.env.get('SUPABASE_SECRET_KEYS')) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ANON_KEY = firstFromJsonDict(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')) || Deno.env.get('SUPABASE_ANON_KEY')!

function normalizeSiteUrl(raw: string | undefined): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '')
  if (!trimmed) return 'https://pioneersresearch.com'
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}
const SITE_URL = normalizeSiteUrl(Deno.env.get('SITE_URL'))

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)
  try {
    return await handle(req)
  } catch (err) {
    console.error('paylink-checkout failed', err)
    return json({ error: 'payment_unavailable' }, 502)
  }
})

/** How recent the recorded consent must be when the payment starts. */
const CONSENT_WINDOW_MS = 15 * 60 * 1000

type Body = { kind?: string; courseId?: string; code?: string; invoiceId?: string; consultationId?: string }

async function handle(req: Request): Promise<Response> {
  if (!paylinkConfigured()) return json({ error: 'payment_unavailable' }, 503)

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'unauthorized' }, 401)
  const userClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } })
  const {
    data: { user },
  } = await userClient.auth.getUser()
  if (!user) return json({ error: 'unauthorized' }, 401)
  if (!paylinkTestAllowed(user.email)) return json({ error: 'payment_unavailable' }, 503)

  let body: Body
  try {
    body = await req.json()
  } catch {
    return json({ error: 'invalid json body' }, 400)
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })

  const { data: profile } = await admin.from('profiles').select('name, role').eq('id', user.id).maybeSingle()
  if (!profile) return json({ error: 'unauthorized' }, 401)
  const { data: contact } = await admin.from('profile_contacts').select('phone').eq('user_id', user.id).maybeSingle()
  const mobile = paylinkMobile(contact?.phone as string | undefined)
  if (!mobile) return json({ error: 'phone_required' }, 400)

  // What is being bought, for how much, and where to return afterwards.
  let row: {
    kind: 'course' | 'invoice' | 'consultation'
    course_id?: string
    invoice_id?: string
    consultation_id?: string
    amount_cents: number
    description: string
  }
  let backPath: string

  if (body.kind === 'course') {
    const priced = await priceCourse(admin, user.id, body.courseId, body.code)
    if ('error' in priced) return json({ error: priced.error }, priced.status)
    row = { kind: 'course', course_id: body.courseId, amount_cents: priced.amount, description: priced.title }
    backPath = `/course/${body.courseId}`
  } else if (body.kind === 'invoice') {
    if (!body.invoiceId) return json({ error: 'missing invoiceId' }, 400)
    const { data: inv } = await admin
      .from('student_invoices')
      .select('id, user_id, title, amount_cents, status')
      .eq('id', body.invoiceId)
      .maybeSingle()
    if (!inv || inv.user_id !== user.id) return json({ error: 'invoice not found' }, 404)
    if (inv.status === 'paid' || inv.status === 'cancelled') return json({ error: 'not payable' }, 409)
    row = { kind: 'invoice', invoice_id: inv.id, amount_cents: inv.amount_cents, description: inv.title }
    backPath = '/student/billing'
  } else if (body.kind === 'consultation') {
    if (!body.consultationId) return json({ error: 'missing consultationId' }, 400)
    const { data: institutionId } = await userClient.rpc('current_institution_id')
    if (!institutionId) return json({ error: 'no institution' }, 403)
    const { data: c } = await admin
      .from('institution_consultations')
      .select('id, institution_id, title, final_price_cents, status')
      .eq('id', body.consultationId)
      .maybeSingle()
    if (!c || c.institution_id !== institutionId) return json({ error: 'consultation not found' }, 404)
    if (c.status !== 'awaiting_payment' || !c.final_price_cents) return json({ error: 'not payable' }, 409)
    row = { kind: 'consultation', consultation_id: c.id, amount_cents: c.final_price_cents, description: c.title }
    backPath = '/institution/consultations'
  } else {
    return json({ error: 'unknown kind' }, 400)
  }

  // No payment without evidence of consent: the browser must first have recorded
  // the payer's explicit no-refund / start-now consent for this very purchase
  // (recordPaymentConsent). The payer inserts that row, so its time and IP are
  // set by the database from the payer's own request (migration 0074).
  const purchaseRef = `${row.kind}:${row.course_id ?? row.invoice_id ?? row.consultation_id}`
  const { data: consent, error: consentErr } = await admin
    .from('consent_events')
    .select('id')
    .eq('user_id', user.id)
    .eq('kind', 'payment_no_refund')
    .eq('ref', purchaseRef)
    .gte('created_at', new Date(Date.now() - CONSENT_WINDOW_MS).toISOString())
    .limit(1)
    .maybeSingle()
  if (consentErr) console.error('consent lookup failed', consentErr)
  if (!consent) return json({ error: 'consent_required' }, 400)

  if (row.amount_cents < 500) return json({ error: 'amount_too_small' }, 400)
  // Paylink caps a single invoice at SAR 10,000 for small businesses unless it
  // approves more in writing (then raise PAYLINK_MAX_SAR); larger amounts go by
  // bank transfer.
  const capSar = Number(Deno.env.get('PAYLINK_MAX_SAR') || '10000')
  if (row.amount_cents > capSar * 100) return json({ error: 'amount_too_large' }, 400)

  const { data: payment, error: insErr } = await admin
    .from('paylink_payments')
    .insert({ ...row, user_id: user.id, is_test: !PAYLINK_LIVE })
    .select('id')
    .single()
  if (insErr || !payment) {
    console.error('paylink_payments insert failed', insErr)
    return json({ error: 'payment_unavailable' }, 500)
  }

  const back = `${SITE_URL}/payment/return?order=${payment.id}&back=${encodeURIComponent(backPath)}`
  const invoice = await addInvoice({
    orderNumber: payment.id,
    amountSar: row.amount_cents / 100,
    title: row.description.slice(0, 200),
    clientName: (profile.name as string) || user.email || 'Customer',
    clientMobile: mobile,
    clientEmail: user.email ?? undefined,
    callBackUrl: back,
    cancelUrl: `${back}&cancelled=1`,
    note: `${row.kind} ${payment.id}`,
  })

  await admin.from('paylink_payments').update({ transaction_no: invoice.transactionNo }).eq('id', payment.id)
  return json({ url: invoice.url, orderId: payment.id })
}

// deno-lint-ignore no-explicit-any
type Admin = any

/** Course price after an optional discount code (same rules as before). */
async function priceCourse(
  admin: Admin,
  userId: string,
  courseId: string | undefined,
  rawCode: string | undefined,
): Promise<{ amount: number; title: string } | { error: string; status: number }> {
  if (!courseId) return { error: 'missing courseId', status: 400 }
  const { data: course } = await admin.from('courses').select('*').eq('id', courseId).maybeSingle()
  if (!course) return { error: 'course not found', status: 404 }
  if (course.code_only) return { error: 'this course requires an access code', status: 403 }
  if (course.completed) return { error: 'this course has ended', status: 409 }
  if (course.price_cents <= 0) return { error: 'this course is free', status: 400 }

  const { data: existing } = await admin
    .from('enrollments')
    .select('id')
    .eq('course_id', courseId)
    .eq('student_id', userId)
    .maybeSingle()
  if (existing) return { error: 'already enrolled', status: 409 }

  if (course.capacity != null) {
    const { count } = await admin.from('enrollments').select('id', { count: 'exact', head: true }).eq('course_id', courseId)
    if ((count ?? 0) >= course.capacity) return { error: 'course is full', status: 409 }
  }

  let amount = course.price_cents as number
  const code = (rawCode || '').trim()
  if (code) {
    const guessKey = `discount:${userId}`
    if (await guessBlocked(admin, guessKey)) return { error: 'too_many_attempts', status: 429 }
    const nowIso = new Date().toISOString()
    const { data: dcs } = await admin
      .from('discount_codes')
      .select('id, percent_off, starts_at, ends_at, new_users_only, first_purchase_only')
      .ilike('code', code.replace(/[\\%_]/g, '\\$&'))
      .eq('active', true)
    // deno-lint-ignore no-explicit-any
    const dc = (dcs ?? []).find((d: any) => (!d.starts_at || d.starts_at <= nowIso) && (!d.ends_at || d.ends_at >= nowIso))
    if (!dc) {
      await recordWrongGuess(admin, guessKey)
      return { error: 'invalid_code', status: 400 }
    }
    const { data: target } = await admin
      .from('discount_code_targets')
      .select('id')
      .eq('discount_code_id', dc.id)
      .eq('course_id', courseId)
      .maybeSingle()
    if (!target) {
      await recordWrongGuess(admin, guessKey)
      return { error: 'invalid_code', status: 400 }
    }
    if (dc.new_users_only) {
      const { data: prof } = await admin.from('profiles').select('created_at').eq('id', userId).maybeSingle()
      const ageDays = prof?.created_at ? (Date.now() - new Date(prof.created_at).getTime()) / 86400000 : 9999
      if (ageDays > 30) return { error: 'invalid_code', status: 400 }
    }
    if (dc.first_purchase_only) {
      const { count } = await admin
        .from('payments')
        .select('id', { count: 'exact', head: true })
        .eq('student_id', userId)
        .eq('status', 'completed')
      if ((count ?? 0) > 0) return { error: 'invalid_code', status: 400 }
    }
    amount = Math.max(500, Math.round((course.price_cents * (100 - dc.percent_off)) / 100))
  }
  return { amount, title: course.title as string }
}
