// Alerts every owner the moment something needs them: a new service request,
// contact/quote message, institution consultation, teacher/institution
// application, uploaded payment receipt, or customer review.
//
// Called by database triggers (migration 0068) through pg_net with
// { source, id } — deployed with Verify JWT OFF because the database calls it.
// It can't be abused to spam: it only acts on a row that really exists in the
// named table, was created in the last 15 minutes, and has not been alerted
// before (owner_alerts is the once-only ledger). It sends:
//   - an in-app notification (dashboard bell) to each owner,
//   - a Web Push to each owner's subscribed devices,
//   - an email to each owner's account address.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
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
const SITE_URL = (Deno.env.get('SITE_URL') || 'https://pioneersresearch.com').trim().replace(/\/+$/, '')

const VAPID_PUBLIC_KEY = (
  Deno.env.get('VAPID_PUBLIC_KEY') ||
  'BKmP41ReZGzp5cXehZCyVmXwoBDLhMUVOmZ-O-dx9FPRVwrT4dHt0smbSl7i5m3fDCPTJ77Lep75TiwGoKm7XtM'
).trim()
const VAPID_PRIVATE_KEY = (Deno.env.get('VAPID_PRIVATE_KEY') || '').trim()
const VAPID_SUBJECT = (Deno.env.get('VAPID_SUBJECT') || 'mailto:abbasfakhraddin@gmail.com').trim()

const SMTP_HOST = Deno.env.get('SMTP_HOST') || 'smtp.gmail.com'
const SMTP_PORT = Number(Deno.env.get('SMTP_PORT') || '465')
const SMTP_USER = Deno.env.get('SMTP_USER')
const SMTP_PASS = Deno.env.get('SMTP_PASS')
const SMTP_FROM = Deno.env.get('SMTP_FROM') || SMTP_USER || ''

const FRESH_MS = 15 * 60 * 1000

const SUBJECTS: Record<string, string> = {
  service_request: 'New service request',
  contact: 'New message / quote request',
  consultation: 'New institution consultation',
  application: 'New application',
  receipt: 'Payment receipt to confirm',
  review: 'New review to approve',
  site_error: 'ALERT - a customer hit an error',
  assigned: 'A new request was assigned to you',
  work_done: 'Work finished - issue the final invoice',
  contact_flag: 'ALERT - contact details shared in chat',
  appointment: 'New appointment booked',
  appointment_confirmed: 'Your appointment is confirmed',
  appointment_cancelled_owner: 'Appointment cancelled by the client',
  appointment_cancelled_client: 'Your appointment was cancelled',
  appointment_reminder_owner: 'Appointment in less than an hour',
  appointment_reminder_client: 'Your appointment is in less than an hour',
  appointment_assigned: 'A consultation was assigned to you',
  appointment_cancelled_trainer: 'A consultation assigned to you was cancelled',
  appointment_reminder_trainer: 'Your consultation is in less than an hour',
}

// Appointment time as the client and the admin read it (Riyadh).
const apptTime = (r: Row) =>
  new Intl.DateTimeFormat('ar-u-ca-gregory-nu-latn', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Riyadh',
  }).format(new Date(String(r.starts_at))) + ' بتوقيت السعودية'
const apptClient = (r: Row) => (r.user_id as string | null) ?? null
const apptTrainer = (r: Row) => (r.assigned_to as string | null) ?? null

// Sources the public can trigger: at most one alert per window, so a burst
// of errors (or someone spamming the table) can't flood the owner's inbox.
const THROTTLE_MS: Record<string, number> = { site_error: 10 * 60 * 1000, contact_flag: 10 * 60 * 1000 }

const SITE_ERROR_AREAS: Record<string, string> = {
  signup_otp: 'إرسال رمز التحقق عند التسجيل',
  signup_profile: 'إكمال إنشاء الحساب بعد رمز التحقق',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

type Row = Record<string, unknown>
interface Alert {
  title: string
  body: string
  path: string
}

interface Source {
  table: string
  freshCol: string
  build: (r: Row) => Alert | null
  /** Alert this one user instead of the owners (e.g. the assigned expert). */
  recipient?: (r: Row) => string | null
  /** Once-only ledger key; defaults to the source name. */
  ledger?: (r: Row) => string
}

const SOURCES: Record<string, Source> = {
  // Consultation bookings (migration 0099). The *_owner ones and the plain one
  // go to the admins; the others go to the client who booked.
  appointment: {
    table: 'appointments',
    freshCol: 'created_at',
    build: (r) => ({ title: 'موعد جديد', body: `${r.client_name} — ${apptTime(r)}\n${r.topic}`, path: '/owner/appointments' }),
  },
  appointment_confirmed: {
    table: 'appointments',
    freshCol: 'created_at',
    recipient: apptClient,
    build: (r) => ({
      title: 'تم تأكيد موعدك',
      body: `${apptTime(r)}، لمدة 30 دقيقة. الاجتماع بالفيديو داخل المنصة، ويفتح زر الدخول قبل الموعد بـ15 دقيقة.`,
      path: '/book',
    }),
  },
  appointment_cancelled_owner: {
    table: 'appointments',
    freshCol: 'cancelled_at',
    build: (r) => ({ title: 'ألغى العميل موعده', body: `${r.client_name} — ${apptTime(r)}`, path: '/owner/appointments' }),
  },
  appointment_cancelled_client: {
    table: 'appointments',
    freshCol: 'cancelled_at',
    recipient: apptClient,
    build: (r) => ({ title: 'أُلغي موعدك', body: `نعتذر، أُلغي موعدك ${apptTime(r)}. يمكنك اختيار موعد آخر.`, path: '/book' }),
  },
  appointment_reminder_owner: {
    table: 'appointments',
    freshCol: 'reminded_at',
    build: (r) => (r.status === 'booked' ? { title: 'لديك موعد خلال ساعة', body: `${r.client_name} — ${apptTime(r)}`, path: '/owner/appointments' } : null),
  },
  appointment_reminder_client: {
    table: 'appointments',
    freshCol: 'reminded_at',
    recipient: apptClient,
    build: (r) => (r.status === 'booked' ? { title: 'موعدك خلال ساعة', body: `${apptTime(r)}. افتح الصفحة واضغط «دخول الاجتماع».`, path: '/book' } : null),
  },
  // The trainer who hosts the consultation (migration 0101).
  appointment_assigned: {
    table: 'appointments',
    freshCol: 'assigned_at',
    recipient: apptTrainer,
    // Handing it to someone else, or back again, is a new alert.
    ledger: (r) => `appointment_assigned:${r.assigned_at}`,
    build: (r) => (r.status === 'booked' ? { title: 'استشارة محوّلة إليك', body: `${r.client_name} — ${apptTime(r)}\n${r.topic}`, path: '/teacher/appointments' } : null),
  },
  appointment_cancelled_trainer: {
    table: 'appointments',
    freshCol: 'cancelled_at',
    recipient: apptTrainer,
    build: (r) => ({ title: 'أُلغيت استشارة محوّلة إليك', body: `${r.client_name} — ${apptTime(r)}`, path: '/teacher/appointments' }),
  },
  appointment_reminder_trainer: {
    table: 'appointments',
    freshCol: 'reminded_at',
    recipient: apptTrainer,
    build: (r) => (r.status === 'booked' ? { title: 'لديك استشارة خلال ساعة', body: `${r.client_name} — ${apptTime(r)}`, path: '/teacher/appointments' } : null),
  },
  assigned: {
    table: 'service_requests',
    freshCol: 'assigned_at',
    recipient: (r) => (r.assigned_teacher_id as string | null) ?? null,
    // A re-assignment to someone else is a new alert for them.
    ledger: (r) => `assigned:${r.assigned_teacher_id}`,
    build: (r) => ({
      title: 'طلب جديد مُسند إليك',
      body: `${r.subject || r.full_name || ''}`.trim() || 'افتح الطلب لمعرفة التفاصيل',
      path: '/teacher/assigned',
    }),
  },
  work_done: {
    table: 'service_requests',
    freshCol: 'work_done_at',
    build: (r) =>
      r.assigned_teacher_id
        ? {
            title: 'المستشار أنهى العمل — أصدر الفاتورة النهائية',
            body: `${r.full_name || ''} — ${r.subject || ''}`.trim(),
            path: '/owner/service-requests',
          }
        : null,
  },
  contact_flag: {
    table: 'contact_flags',
    freshCol: 'created_at',
    build: (r) => ({
      title: r.masked ? 'محاولة مشاركة وسيلة تواصل في المحادثة (تم حجبها)' : 'كلام عن التواصل خارج المنصة',
      body: `${r._sender_name || 'مستخدم'}: ${String(r.original || '').replace(/\s+/g, ' ').slice(0, 160)}`,
      path: r.source === 'service_messages' ? '/owner/service-requests' : '/owner/messages',
    }),
  },
  service_request: {
    table: 'service_requests',
    freshCol: 'created_at',
    build: (r) => ({
      title: 'طلب خدمة جديد',
      body: `${r.full_name || 'عميل'} — ${r.subject || ''}`.trim(),
      path: '/owner/service-requests',
    }),
  },
  contact: {
    table: 'contact_messages',
    freshCol: 'created_at',
    build: (r) => {
      const msg = String(r.message || '')
      const quote = msg.startsWith('طلب عرض سعر') || msg.startsWith('Quote request')
      return {
        title: quote ? 'طلب عرض سعر جديد' : 'رسالة تواصل جديدة',
        body: `${r.name || ''}: ${msg.replace(/\s+/g, ' ').slice(0, 140)}`,
        path: '/owner/contact',
      }
    },
  },
  consultation: {
    table: 'institution_consultations',
    freshCol: 'created_at',
    build: (r) => ({ title: 'استشارة مؤسسة جديدة', body: String(r.title || ''), path: '/owner/institution-consultations' }),
  },
  application: {
    table: 'profiles',
    freshCol: 'created_at',
    build: (r) =>
      r.role === 'teacher'
        ? { title: 'طلب انضمام مدرّب', body: String(r.name || ''), path: '/owner/applications' }
        : r.role === 'institution'
          ? { title: 'تسجيل مؤسسة جديدة', body: String(r.name || ''), path: '/owner/institutions' }
          : null,
  },
  receipt: {
    table: 'student_invoices',
    freshCol: 'receipt_submitted_at',
    build: (r) => ({ title: 'إيصال دفع بانتظار التأكيد', body: String(r.title || ''), path: '/owner/billing' }),
  },
  review: {
    table: 'testimonials',
    freshCol: 'created_at',
    build: (r) => ({ title: 'رأي عميل بانتظار الموافقة', body: `${r.name || ''}: ${String(r.body || '').slice(0, 120)}`, path: '/owner/reviews' }),
  },
  site_error: {
    table: 'site_errors',
    freshCol: 'created_at',
    build: (r) => ({
      title: 'عميل واجه خطأ في الموقع',
      body:
        `${SITE_ERROR_AREAS[String(r.area)] || String(r.area)}` +
        `${r.email ? ` — ${r.email}` : ''}` +
        `${r.detail ? `\n${String(r.detail).slice(0, 200)}` : ''}`,
      path: '/owner/accounts',
    }),
  },
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)
  let body: { source?: string; id?: string }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'invalid json' }, 400)
  }
  const src = SOURCES[body.source || '']
  if (!src || !body.id || !/^[0-9a-f-]{36}$/i.test(body.id)) return json({ error: 'bad request' }, 400)

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })

  const { data: row } = await admin.from(src.table).select('*').eq('id', body.id).maybeSingle()
  if (!row) return json({ skipped: 'not found' })
  const fresh = row[src.freshCol] ? Date.now() - new Date(String(row[src.freshCol])).getTime() < FRESH_MS : false
  if (!fresh) return json({ skipped: 'not fresh' })
  if (body.source === 'contact_flag' && row.user_id) {
    const { data: sender } = await admin.from('profiles').select('name, role').eq('id', row.user_id).maybeSingle()
    row._sender_name = sender ? `${sender.name} (${sender.role === 'teacher' ? 'مستشار' : 'طالب'})` : ''
  }
  const alert = src.build(row)
  if (!alert) return json({ skipped: 'not applicable' })

  const throttle = THROTTLE_MS[body.source || '']
  if (throttle) {
    const { count } = await admin
      .from('owner_alerts')
      .select('row_id', { count: 'exact', head: true })
      .eq('source', body.source)
      .gt('created_at', new Date(Date.now() - throttle).toISOString())
    if ((count ?? 0) > 0) return json({ skipped: 'throttled' })
  }

  // Once-only: the ledger insert wins exactly once per (source, row).
  const { data: claimed } = await admin
    .from('owner_alerts')
    .upsert({ source: src.ledger ? src.ledger(row) : body.source, row_id: body.id }, { onConflict: 'source,row_id', ignoreDuplicates: true })
    .select('row_id')
  if (!claimed || claimed.length === 0) return json({ skipped: 'already alerted' })

  let ownerIds: string[]
  if (src.recipient) {
    const one = src.recipient(row)
    if (!one) return json({ skipped: 'no recipient' })
    ownerIds = [one]
  } else {
    const { data: owners } = await admin.from('profiles').select('id').eq('role', 'owner')
    ownerIds = (owners ?? []).map((o) => o.id as string)
  }
  if (ownerIds.length === 0) return json({ skipped: 'no owners' })

  const result = { inApp: 0, push: 0, email: 0 }

  // 1. Dashboard bell
  const { error: nErr } = await admin.from('notifications').insert(
    ownerIds.map((uid) => ({ user_id: uid, kind: src.recipient && body.source !== 'assigned' ? String(body.source) : `owner_${body.source}`, title: alert.title, body: alert.body, url: alert.path })),
  )
  if (!nErr) result.inApp = ownerIds.length

  // 2. Web Push
  if (VAPID_PRIVATE_KEY) {
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
    const { data: subs } = await admin.from('push_subscriptions').select('id, endpoint, p256dh, auth').in('user_id', ownerIds)
    const dead: string[] = []
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint as string, keys: { p256dh: s.p256dh as string, auth: s.auth as string } },
          JSON.stringify({ title: alert.title, body: alert.body, url: alert.path, tag: `owner:${body.source}:${body.id}` }),
        )
        result.push += 1
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) dead.push(s.id as string)
      }
    }
    if (dead.length) await admin.from('push_subscriptions').delete().in('id', dead)
  }

  // 3. Email
  if (SMTP_USER && SMTP_PASS) {
    const emails: string[] = []
    for (const uid of ownerIds) {
      const { data } = await admin.auth.admin.getUserById(uid)
      const e = data?.user?.email
      if (e && !e.endsWith('.invalid')) emails.push(e)
    }
    if (emails.length) {
      const client = new SMTPClient({
        connection: { hostname: SMTP_HOST, port: SMTP_PORT, tls: SMTP_PORT === 465, auth: { username: SMTP_USER, password: SMTP_PASS } },
      })
      try {
        for (const to of emails) {
          await client.send({
            from: SMTP_FROM,
            to,
            // ASCII-only subject: denomailer mis-folds UTF-8 subjects, dropping the From
            // header so Gmail rejects the mail. The Arabic title is in the body.
            subject: `Pioneers Health Research - ${SUBJECTS[body.source || ''] || 'New activity'}`,
            content: `${alert.title}\n\n${alert.body}\n\n${src.recipient ? 'افتح الصفحة' : 'افتح لوحة الإدارة'}: ${SITE_URL}${alert.path}`,
          })
          result.email += 1
        }
      } catch (err) {
        console.error('owner alert email failed', err)
      } finally {
        // Not awaited: denomailer's close() can spin the CPU into the 546 worker limit.
        void client.close().catch(() => {})
      }
    }
  }

  return json({ alerted: true, ...result })
})
