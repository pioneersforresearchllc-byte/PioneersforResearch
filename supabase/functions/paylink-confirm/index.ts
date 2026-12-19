// Confirms a Paylink payment and grants what was bought.
//
// Called two ways, both handled the same:
//   1. By the payer's browser on /payment/return: { order: <paylink_payments.id> }
//   2. By Paylink's webhook (set in my.paylink.sa → Settings → Webhook, API v1
//      or v2): { transactionNo, merchantOrderNumber, orderStatus, amount, ... }
//
// Neither caller is trusted: we always ask Paylink for the invoice ourselves,
// check it is "Paid" and that the amount matches what we priced, then settle
// once (paylink_settle is idempotent). So this function needs no secret, and
// must be deployed WITHOUT JWT verification, because Paylink sends no Supabase
// token:   npx supabase functions deploy paylink-confirm --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2'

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

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } })
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)
  if (!paylinkConfigured()) return json({ error: 'payment_unavailable' }, 503)

  // deno-lint-ignore no-explicit-any
  let body: any = {}
  try {
    body = await req.json()
  } catch {
    return json({ error: 'invalid json body' }, 400)
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })

  // Find our payment row: by our order id (browser, or Paylink's
  // merchantOrderNumber) or by Paylink's transaction number.
  const order = String(body.order || body.merchantOrderNumber || body.orderNumber || '')
  const txn = String(body.transactionNo || '')
  let query = admin.from('paylink_payments').select('id, amount_cents, status, transaction_no, kind')
  if (UUID.test(order)) query = query.eq('id', order)
  else if (txn) query = query.eq('transaction_no', txn)
  // No order (e.g. Paylink's "Test" button): acknowledge so it is not retried.
  else return json({ status: 'unknown' })
  const { data: payment } = await query.maybeSingle()
  // Answer 200 to unknown orders so Paylink does not keep retrying them.
  if (!payment) return json({ status: 'unknown' })
  if (payment.status === 'paid') return json({ status: 'paid', kind: payment.kind })
  if (!payment.transaction_no) return json({ status: 'pending', kind: payment.kind })

  try {
    const inv = await getInvoice(payment.transaction_no)
    if (inv.paid) {
      if (Math.round(inv.amountSar * 100) !== payment.amount_cents) {
        console.error('paylink amount mismatch', payment.id, inv.amountSar, payment.amount_cents)
        return json({ status: 'review', kind: payment.kind })
      }
      const { error } = await admin.rpc('paylink_settle', { p_payment: payment.id, p_method: inv.paymentMethod })
      if (error) {
        console.error('paylink_settle failed', payment.id, error)
        return json({ error: 'settle_failed' }, 500) // 500 so Paylink retries
      }
      return json({ status: 'paid', kind: payment.kind })
    }
    if (inv.cancelled) {
      await admin.from('paylink_payments').update({ status: 'cancelled' }).eq('id', payment.id).eq('status', 'pending')
      return json({ status: 'cancelled', kind: payment.kind })
    }
    return json({ status: 'pending', kind: payment.kind })
  } catch (err) {
    console.error('paylink-confirm failed', payment.id, err)
    return json({ error: 'confirm_failed' }, 502)
  }
})
