// Called right after supabase.auth.signUp() during student/teacher
// registration, using that brand-new session's JWT. Generates a 6-digit
// code, stores only its hash + a 10-minute expiry, and emails it via SMTP.
// The account has no profiles row yet at this point — create-profile
// refuses to run until this code is verified (see verify-signup-otp),
// which is what actually blocks bots from completing registration, not
// just the UI flow. Sandboxed like send-otp: with no SMTP_USER/SMTP_PASS
// set, the code is returned directly in the response instead of emailed.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { SMTPClient } from '../_shared/smtp.ts'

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
const SMTP_HOST = Deno.env.get('SMTP_HOST') || 'smtp.gmail.com'
const SMTP_PORT = Number(Deno.env.get('SMTP_PORT') || '465')
const SMTP_USER = Deno.env.get('SMTP_USER')
const SMTP_PASS = Deno.env.get('SMTP_PASS')
const SMTP_FROM = Deno.env.get('SMTP_FROM') || SMTP_USER || ''
const RESEND_COOLDOWN_MS = 5 * 60 * 1000
const MAX_CODES_PER_DAY = 5
const DAY_MS = 24 * 60 * 60 * 1000
const SEND_TIMEOUT_MS = 15 * 1000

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

async function sendOtpEmail(to: string, code: string): Promise<'sent' | 'not_configured' | 'failed'> {
  if (!SMTP_USER || !SMTP_PASS) return 'not_configured'
  const client = new SMTPClient({
    connection: {
      hostname: SMTP_HOST,
      port: SMTP_PORT,
      tls: SMTP_PORT === 465,
      auth: { username: SMTP_USER, password: SMTP_PASS },
    },
  })
  try {
    // Plain-text ONLY (no `html`) — the multipart/alternative message that
    // denomailer builds when both are present was rendering as raw MIME
    // source in some clients. A single text/plain part is bulletproof, and
    // the 6-digit code is all that matters here anyway.
    // ASCII-only subject + code up front — a non-ASCII (Arabic) subject gets
    // RFC-2047 encoded-word wrapped ("=?utf-8?Q?…?="), which some clients
    // failed to decode and showed as raw source. Keeping the code in plain
    // ASCII digits guarantees it's always readable.
    // A hung SMTP connection must not run the worker into its limit — give
    // up after SEND_TIMEOUT_MS and let the caller use the fallback instead.
    await Promise.race([
      client.send({
        from: SMTP_FROM,
        to,
        subject: `Pioneers for Research - Verification Code: ${code}`,
        content:
          `Your verification code is: ${code}\n` +
          `Valid for 10 minutes.\n\n` +
          `رمز تأكيد إنشاء حسابك: ${code}\n` +
          `صالح لمدة 10 دقائق. إذا لم تطلب هذا الرمز، تجاهل هذه الرسالة.`,
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('smtp timeout')), SEND_TIMEOUT_MS)),
    ])
    return 'sent'
  } catch (err) {
    // Real delivery failure — most likely the mailbox's sending limit was
    // hit, not a bad address. The caller asks the customer to resend; the
    // account is never accepted without a verified code.
    console.error('smtp send failed', err)
    return 'failed'
  } finally {
    // Not awaited: denomailer's close() can spin the CPU into the 546 worker
    // limit AFTER the mail was sent, so the caller would see a failure.
    void client.close().catch(() => {})
  }
}

// Used only when real SMTP delivery fails (see above) — tells a typo'd or
// fake domain (no mail server) apart from our own sending problem, so the
// customer gets "check your email address" instead of "try again".
async function domainHasMx(email: string): Promise<boolean> {
  const domain = email.split('@')[1]
  if (!domain) return false
  try {
    const records = await Deno.resolveDns(domain, 'MX')
    return records.length > 0
  } catch {
    return false
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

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

  // A verified user shouldn't be able to keep re-requesting codes once
  // they already have a profile (registration is a one-time flow).
  const { data: existingProfile } = await admin.from('profiles').select('id').eq('id', user.id).maybeSingle()
  if (existingProfile) return json({ error: 'already registered' }, 409)

  const { data: recent } = await admin
    .from('signup_otps')
    .select('created_at')
    .eq('user_id', user.id)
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
    .from('signup_otps')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .gt('created_at', new Date(Date.now() - DAY_MS).toISOString())
  if ((sentToday ?? 0) >= MAX_CODES_PER_DAY) return json({ error: 'rate_limited', retryAfterSeconds: 3600 }, 429)

  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000))
  const codeHash = await sha256Hex(code)
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

  // Store the code BEFORE emailing it: if anything dies after the mail goes
  // out, the code the customer received is still valid on the OTP page.
  const { data: otpRow, error: insertErr } = await admin
    .from('signup_otps')
    .insert({ user_id: user.id, code_hash: codeHash, expires_at: expiresAt })
    .select('id')
    .single()
  if (insertErr || !otpRow) return json({ error: insertErr?.message ?? 'insert failed' }, 500)

  const emailResult = await sendOtpEmail(user.email, code)

  // Sending failed: never accept the account without a confirmed email.
  // Drop the unsent code (so the 5-minute resend wait does not apply to a code
  // nobody received) and tell the client; the code page offers "resend".
  if (emailResult === 'failed') {
    await admin.from('signup_otps').delete().eq('id', otpRow.id)
    const validDomain = await domainHasMx(user.email)
    if (!validDomain) return json({ error: 'invalid_email' }, 400)
    return json({ error: 'email_send_failed' }, 503)
  }

  return json({
    sent: true,
    emailed: emailResult === 'sent',
    ...(emailResult === 'not_configured' ? { devCode: code } : {}),
  })
})
