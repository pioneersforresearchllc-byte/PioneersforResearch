// Lets a signed-in person permanently delete their own account (App Store 5.1.1
// and Google Play require it). Body: { name, company }: what they typed to
// confirm, checked again here: their own full name and the platform's name.
//
// Order matters: the records the privacy policy says we keep are archived first
// (migration 0098) and nothing is deleted if that fails. Deleting the auth user
// then cascades to the profile and everything tied to it. Owner accounts are
// refused: losing the last one would lock everybody out of the admin pages.
import { createClient } from 'npm:@supabase/supabase-js@2'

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

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Buckets whose files sit in a folder named after the user. Payment receipts and
// service files are left alone: they belong to the records that are kept.
const PERSONAL_BUCKETS = ['avatars', 'submission-files', 'certificate-issuances', 'teacher-cv-documents']

const COMPANY_NAMES = ['الرواد', 'Pioneers']

// Same rule as web/src/lib/typedConfirm.ts: keep the two in step.
function normalizeTyped(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u064B-\u0652\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'unauthorized' }, 401)
  const userClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } })
  const {
    data: { user },
    error: userErr,
  } = await userClient.auth.getUser()
  if (userErr || !user) return json({ error: 'unauthorized' }, 401)

  let body: { name?: unknown; company?: unknown }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'invalid json body' }, 400)
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: profile, error: profileErr } = await admin
    .from('profiles')
    .select('role, name')
    .eq('id', user.id)
    .maybeSingle()
  if (profileErr || !profile) return json({ error: 'delete_failed' }, 500)
  if (profile.role === 'owner') return json({ error: 'owner_account' }, 403)
  const typedName = normalizeTyped(String(body?.name ?? ''))
  const typedCompany = normalizeTyped(String(body?.company ?? ''))
  if (
    !typedName ||
    typedName !== normalizeTyped(profile.name) ||
    !COMPANY_NAMES.some((c) => normalizeTyped(c) === typedCompany)
  ) {
    return json({ error: 'confirm_mismatch' }, 400)
  }

  const { data: kept, error: archiveErr } = await admin.rpc('archive_account_records', { p_user: user.id })
  if (archiveErr) {
    console.error('archive failed, nothing deleted', archiveErr)
    return json({ error: 'delete_failed' }, 500)
  }

  const { error: deleteErr } = await admin.auth.admin.deleteUser(user.id)
  if (deleteErr) {
    console.error('deleteUser failed', deleteErr)
    return json({ error: 'delete_failed' }, 500)
  }

  // The account is gone; a file that fails to go is logged for manual cleanup.
  for (const bucket of PERSONAL_BUCKETS) {
    for (;;) {
      const { data: files, error: listErr } = await admin.storage.from(bucket).list(user.id, { limit: 100 })
      if (listErr) console.error('cleanup: list failed', bucket, user.id, listErr)
      if (!files?.length) break
      const { data: removed, error } = await admin.storage.from(bucket).remove(files.map((f) => `${user.id}/${f.name}`))
      if (error || !removed?.length) {
        console.error('cleanup: remove failed', bucket, user.id, error)
        break
      }
    }
  }

  return json({ deleted: true, recordsKept: kept === true })
})
