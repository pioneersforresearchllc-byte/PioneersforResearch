import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'
import { APP_URL_SCHEME } from '@/lib/platform'

export const OAUTH_NEXT_KEY = 'pioneers.oauthNext'

/**
 * "Continue with Google" — starts the Supabase OAuth redirect flow.
 * `next` sends a brand-new Google user (no profile yet) to that page instead
 * of the student sign-up step — e.g. the teacher application.
 */
export function GoogleButton({ next, label }: { next?: string; label?: string } = {}) {
  const { t } = useLanguage()
  const [busy, setBusy] = useState(false)

  const signIn = async () => {
    setBusy(true)
    // Kept in the browser rather than the redirect URL, so it can't trip
    // Supabase's redirect allowlist (which matches the exact callback URL).
    try {
      if (next) sessionStorage.setItem(OAUTH_NEXT_KEY, next)
      else sessionStorage.removeItem(OAUTH_NEXT_KEY)
    } catch {
      // storage blocked — falls back to the normal student flow
    }
    // Tested in place (not through IS_APP) so the website build drops the import.
    if (import.meta.env.MODE === 'app') {
      // Google refuses to run inside an embedded web view, so the apps open it
      // in the system browser; AppShell picks up the return trip.
      const { data } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${APP_URL_SCHEME}://auth/callback`, skipBrowserRedirect: true },
      })
      if (data.url) {
        const { Browser } = await import('@capacitor/browser')
        await Browser.open({ url: data.url })
      }
      setBusy(false)
      return
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      // Uses whatever origin the app is served from, so the same code works
      // on the Cloudflare Pages site and its preview domains — each just
      // needs to be in Supabase's redirect allowlist.
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) setBusy(false)
    // On success the browser is already navigating to Google.
  }

  return (
    <button
      type="button"
      onClick={() => void signIn()}
      disabled={busy}
      className="flex w-full items-center justify-center gap-2.5 rounded-md border border-border bg-white py-3 text-[14.5px] font-medium text-navy hover:bg-bg-soft disabled:opacity-60"
    >
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
        />
        <path
          fill="#34A853"
          d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
        />
        <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z" />
        <path
          fill="#EA4335"
          d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.47.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
        />
      </svg>
      {label ?? t('auth.continueWithGoogle')}
    </button>
  )
}
