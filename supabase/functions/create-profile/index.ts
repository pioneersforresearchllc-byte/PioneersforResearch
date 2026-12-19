// Creates the `profiles` row for a just-registered auth user, using the
// service role so it works regardless of whether the project requires
// email confirmation (a brand-new user may not have a session yet, so the
// client can't rely on RLS's `id = auth.uid()` self-insert policy).
import { createClient } from 'npm:@supabase/supabase-js@2'

// This project migrated to Supabase's new JWT Signing Keys, which
// deprecates the auto-injected SUPABASE_SERVICE_ROLE_KEY in favor of a JSON
// dictionary (SUPABASE_SECRET_KEYS). Prefer the new one; fall back to the
// legacy var for projects that haven't migrated.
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

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

interface StudentPayload {
  user_id: string
  role: 'student'
  name: string
  username: string
}

interface TeacherPayload {
  user_id: string
  role: 'teacher'
  name: string
  username: string
  specialty: string
  qualification: string
  years_experience: number
  cv_text: string
  cv_file_url?: string
}

interface InstitutionPayload {
  user_id: string
  role: 'institution'
  name: string
  username: string
  institution: {
    name: string
    org_type?: string
    registration_number?: string
    country?: string
    city?: string
    contact_name?: string
    contact_title?: string
    contact_email?: string
    contact_phone?: string
    consultation_type?: string
    size?: string
  }
}

type Payload = StudentPayload | TeacherPayload | InstitutionPayload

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
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  let payload: Payload
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'invalid json body' }, 400)
  }

  if (!payload.user_id || !payload.name?.trim() || !payload.username?.trim()) {
    return json({ error: 'missing required fields' }, 400)
  }
  if (payload.role !== 'student' && payload.role !== 'teacher' && payload.role !== 'institution') {
    return json({ error: 'invalid role' }, 400)
  }

  // Every signup flow calls this with the new user's own session; refuse to
  // create a profile (and pick its role) for somebody else's account.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: caller } = await admin.auth.getUser(token)
  if (!caller?.user || caller.user.id !== payload.user_id) return json({ error: 'not your account' }, 403)

  // Verify the auth user actually exists and has no profile yet.
  const { data: authUser, error: authErr } = await admin.auth.admin.getUserById(payload.user_id)
  if (authErr || !authUser?.user) return json({ error: 'unknown user_id' }, 404)

  const { data: existing } = await admin
    .from('profiles')
    .select('id')
    .eq('id', payload.user_id)
    .maybeSingle()
  if (existing) return json({ error: 'profile already exists' }, 409)

  // A user who signed in through an OAuth provider (Google) already has a
  // provider-verified email, so they don't go through our signup_otps flow.
  // Everyone else must have a verified OTP — the actual bot gate, enforced
  // here so it can't be skipped by calling this function directly.
  const identities = authUser.user.identities ?? []
  const isOAuthUser =
    identities.some((i) => i.provider && i.provider !== 'email') ||
    (authUser.user.app_metadata?.provider && authUser.user.app_metadata.provider !== 'email')

  if (!isOAuthUser) {
    const { data: verifiedOtp } = await admin
      .from('signup_otps')
      .select('id')
      .eq('user_id', payload.user_id)
      .eq('consumed', true)
      .maybeSingle()
    if (!verifiedOtp) return json({ error: 'email not verified' }, 403)
  }

  const row =
    payload.role === 'student'
      ? {
          id: payload.user_id,
          role: 'student' as const,
          status: 'active' as const,
          name: payload.name.trim(),
          username: payload.username.trim(),
        }
      : payload.role === 'teacher'
        ? {
            id: payload.user_id,
            role: 'teacher' as const,
            status: 'pending' as const,
            name: payload.name.trim(),
            username: payload.username.trim(),
            specialty: payload.specialty?.trim() || null,
            qualification: payload.qualification?.trim() || null,
            years_experience: Number.isFinite(payload.years_experience) ? payload.years_experience : null,
            cv_text: payload.cv_text?.trim() || null,
            cv_file_url: payload.cv_file_url?.trim() || null,
          }
        : {
            // Institution accounts start pending until an admin verifies the
            // organisation (same gate as teacher applications).
            id: payload.user_id,
            role: 'institution' as const,
            status: 'pending' as const,
            name: payload.name.trim(),
            username: payload.username.trim(),
          }

  const { data, error } = await admin.from('profiles').insert(row).select('*').single()
  if (error) {
    // Unique violation on username is the one expected failure mode here.
    const status = error.code === '23505' ? 409 : 500
    return json({ error: error.message }, status)
  }

  // For institutions, also create the organisation record + make the
  // registering user its admin member.
  if (payload.role === 'institution') {
    const inst = payload.institution || ({} as InstitutionPayload['institution'])
    const { data: institution, error: instErr } = await admin
      .from('institutions')
      .insert({
        primary_contact_user_id: payload.user_id,
        name: (inst.name || payload.name).trim(),
        org_type: inst.org_type?.trim() || null,
        registration_number: inst.registration_number?.trim() || null,
        country: inst.country?.trim() || null,
        city: inst.city?.trim() || null,
        contact_name: inst.contact_name?.trim() || null,
        contact_title: inst.contact_title?.trim() || null,
        contact_email: inst.contact_email?.trim() || null,
        contact_phone: inst.contact_phone?.trim() || null,
        consultation_type: inst.consultation_type?.trim() || null,
        size: inst.size?.trim() || null,
      })
      .select('id')
      .single()
    const { error: memberErr } = instErr
      ? { error: instErr }
      : await admin
          .from('institution_members')
          .insert({ institution_id: institution.id, user_id: payload.user_id, member_role: 'admin' })
    if (memberErr) {
      // Roll back so a retry starts clean instead of hitting
      // "profile already exists" with no organisation behind it.
      if (institution) await admin.from('institutions').delete().eq('id', institution.id)
      await admin.from('profiles').delete().eq('id', payload.user_id)
      return json({ error: memberErr.message }, 500)
    }
  }

  return json({ profile: data })
})
