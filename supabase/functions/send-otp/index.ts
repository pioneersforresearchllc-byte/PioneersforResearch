// Step 2 of owner login. Called by an already-password-authenticated
// session (Authorization header carries that user's JWT). Generates a real
// 6-digit code, stores only its hash + a 10-minute expiry, and emails it via
// SMTP (e.g. the owner's own Gmail account). Sandboxed by default: with no
// SMTP_USER/SMTP_PASS set, the email send is skipped and the code is
// returned directly in the response (only to this same authenticated owner
// — never logged or exposed elsewhere) so the flow is fully testable before
// real credentials exist. Set SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS (and
// optionally SMTP_FROM) as function secrets to switch to real delivery —
// no code change needed.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { SMTPClient } from '../_shared/smtp.ts'

// This project migrated to Supabase's new JWT Signing Keys, which
// deprecates the auto-injected SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY
// in favor of JSON dictionaries (SUPABASE_SECRET_KEYS / SUPABASE_PUBLISHABLE_KEYS).
// Prefer the new ones; fall back to the legacy vars for projects that
// haven't migrated.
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
// Defaults target Gmail's SMTP server; override SMTP_HOST/SMTP_PORT to use
// a different provider. SMTP_USER must be the full mailbox address;
// SMTP_PASS must be a Gmail "App Password" (16 chars, from Google Account →
// Security → 2-Step Verification → App passwords) — a regular Gmail
// password is rejected by Google for SMTP auth.
const SMTP_HOST = Deno.env.get('SMTP_HOST') || 'smtp.gmail.com'
const SMTP_PORT = Number(Deno.env.get('SMTP_PORT') || '465')
const SMTP_USER = Deno.env.get('SMTP_USER')
const SMTP_PASS = Deno.env.get('SMTP_PASS')
const SMTP_FROM = Deno.env.get('SMTP_FROM') || SMTP_USER || ''
const RESEND_COOLDOWN_MS = 5 * 60 * 1000
const MAX_CODES_PER_DAY = 10
const DAY_MS = 24 * 60 * 60 * 1000
// A device that verified an OTP within this window skips the email on its next
// logins. Kept in sync with is_verified_owner()'s 48h re-auth window.
const TRUST_WINDOW_MS = 48 * 60 * 60 * 1000

// Browser calls to Edge Functions are cross-origin (the site runs on
// Cloudflare Pages, the function on supabase.co), so without these headers the
// browser blocks the response entirely — curl/server-to-server calls never
// hit this since CORS is a browser-only enforcement.
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } })
}

async function sha256Hex(input: string) {
  const data = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// TEMP diagnostic return shape (ok + reason) instead of a plain boolean, so
// send-otp's response can surface exactly why SMTP failed — remove once
// delivery is confirmed working.
async function sendOtpEmail(to: string, code: string): Promise<{ ok: boolean; reason: string }> {
  if (!SMTP_USER || !SMTP_PASS) return { ok: false, reason: 'SMTP_USER or SMTP_PASS not set' }
  const client = new SMTPClient({
    connection: {
      hostname: SMTP_HOST,
      port: SMTP_PORT,
      tls: SMTP_PORT === 465,
      auth: { username: SMTP_USER, password: SMTP_PASS },
    },
  })
  try {
    // ASCII-only subject + code up front so it can't be garbled by a
    // client that fails to decode an RFC-2047 encoded-word Arabic subject.
    await client.send({
      from: SMTP_FROM,
      to,
      subject: `Pioneers for Research - Login Code: ${code}`,
      content: `Your admin login code is: ${code}\nValid for 10 minutes.\n\nرمز الدخول إلى بوابة الإدارة: ${code}\nصالح لمدة 10 دقائق.`,
    })
    return { ok: true, reason: '' }
  } catch (err) {
    return { ok: false, reason: String(err) }
  } finally {
    // Not awaited: denomailer's close() can spin the CPU into the 546 worker
    // limit AFTER the mail was sent, so the caller would see a failure.
    void client.close().catch(() => {})
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS })

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'missing authorization' }, 401)

  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  })
  const {
    data: { user },
    error: userErr,
  } = await userClient.auth.getUser()
  if (userErr || !user || !user.email) return json({ error: 'unauthorized' }, 401)

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || profile.role !== 'owner') return json({ error: 'not an owner account' }, 403)

  // SCFHS review account (migration 0093): a temporary admin minted with an
  // expiry date. The external reviewer cannot receive our emailed code, so
  // until otp_exempt_until it is let in without one — same verified row the
  // trusted-device path writes. Read separately so a missing column (before
  // 0093 runs) just falls through to the normal code.
  const { data: review } = await admin
    .from('profiles')
    .select('otp_exempt_until, is_temp_admin')
    .eq('id', user.id)
    .maybeSingle()
  const exemptUntil = review?.otp_exempt_until ? new Date(review.otp_exempt_until).getTime() : 0
  if (review?.is_temp_admin && exemptUntil > Date.now()) {
    await admin.from('admin_login_otps').insert({
      user_id: user.id,
      code_hash: 'review-account-skip',
      expires_at: new Date().toISOString(),
      consumed: true,
      verified_at: new Date().toISOString(),
    })
    await admin.from('login_events').insert({ user_id: user.id })
    return json({ skipped: true, review: true })
  }

  // A recognised device that verified an OTP within the last 48h skips the
  // email entirely: we write a fresh consumed+verified OTP row so
  // is_verified_owner() passes, and tell the client to route straight in.
  let deviceId: string | undefined
  try {
    deviceId = ((await req.json()) as { deviceId?: string })?.deviceId
  } catch {
    // no body — treated as an unrecognised device, OTP is sent
  }
  if (deviceId) {
    const deviceHash = await sha256Hex(deviceId)
    const { data: device } = await admin
      .from('admin_trusted_devices')
      .select('last_verified_at')
      .eq('user_id', user.id)
      .eq('device_hash', deviceHash)
      .maybeSingle()
    if (device && Date.now() - new Date(device.last_verified_at).getTime() < TRUST_WINDOW_MS) {
      await admin.from('admin_login_otps').insert({
        user_id: user.id,
        code_hash: 'trusted-device-skip',
        expires_at: new Date().toISOString(),
        consumed: true,
        verified_at: new Date().toISOString(),
      })
      await admin.from('login_events').insert({ user_id: user.id })
      return json({ skipped: true })
    }
  }

  // Rate-limit only real (unconsumed) sends — the auto-verified skip rows above
  // are consumed immediately and must not block a later genuine send.
  const { data: recent } = await admin
    .from('admin_login_otps')
    .select('created_at')
    .eq('user_id', user.id)
    .eq('consumed', false)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (recent) {
    const waitMs = RESEND_COOLDOWN_MS - (Date.now() - new Date(recent.created_at).getTime())
    if (waitMs > 0) return json({ error: 'rate_limited', retryAfterSeconds: Math.ceil(waitMs / 1000) }, 429)
  }

  // Daily cap on codes sent (migration 0097 counts guesses per code): with 5
  // tries per code this keeps guessing to a handful of tries a day.
  const { count: sentToday } = await admin
    .from('admin_login_otps')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .not('code_hash', 'in', '(trusted-device-skip,review-account-skip)')
    .gt('created_at', new Date(Date.now() - DAY_MS).toISOString())
  if ((sentToday ?? 0) >= MAX_CODES_PER_DAY) return json({ error: 'rate_limited', retryAfterSeconds: 3600 }, 429)

  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000))
  const codeHash = await sha256Hex(code)
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

  const { error: insertErr } = await admin
    .from('admin_login_otps')
    .insert({ user_id: user.id, code_hash: codeHash, expires_at: expiresAt })
  if (insertErr) return json({ error: insertErr.message }, 500)

  // Sandbox (no SMTP configured): hand the code back directly so the flow is
  // testable, and the client isn't left waiting on a send that won't happen.
  if (!SMTP_USER || !SMTP_PASS) {
    return json({ sent: true, emailed: false, devCode: code })
  }

  // Real delivery: send the email in the BACKGROUND so the login response
  // returns immediately (SMTP to Zoho can take several seconds, which made
  // the login button appear to hang). EdgeRuntime.waitUntil keeps the function
  // alive until the send finishes after we've already responded.
  const sendPromise = sendOtpEmail(user.email, code)
  try {
    ;(globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(sendPromise)
  } catch {
    // No waitUntil in this runtime — let it run fire-and-forget.
    void sendPromise
  }
  return json({ sent: true, emailed: true })
})
