import { createClient } from '@supabase/supabase-js'
import { IS_APP } from '@/lib/platform'
// TODO(phase 0 follow-up): once migrations are applied, regenerate with
// `supabase gen types typescript --project-id <ref> --schema public` and
// swap this for `createClient<Database>(...)`.

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY — copy web/.env.example to web/.env.local and fill them in.',
  )
}

// In the Android / iOS apps Google sign-in comes back through a custom URL
// scheme, which another app could also claim: PKCE makes a stolen code useless.
// AppShell exchanges the code itself, so the client must not look for one.
export const supabase = createClient(
  url,
  publishableKey,
  IS_APP ? { auth: { flowType: 'pkce', detectSessionInUrl: false } } : undefined,
)
