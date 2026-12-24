import { useSyncExternalStore } from 'react'

/**
 * Google Tag Manager, loaded only after the visitor accepts it in the cookie
 * notice. Never started on dashboards, or on pages whose address can carry a
 * sign-in token, a call or a certificate id.
 */
export const GTM_ID = 'GTM-TPJNJXDK'
const KEY = 'pfr-ads-consent'
const PRIVATE = /^\/(owner|student|teacher|institution|auth|call|group-call|attend|payment|my-requests|owner-login|owner-otp|forgot-password|reset-password)(\/|$)|^\/verify\/./

export type AdsConsent = 'granted' | 'denied' | 'unset'
export const isPrivatePath = (path: string) => PRIVATE.test(path)

const listeners = new Set<() => void>()
// Used when storage is blocked: no choice can be kept, so nothing is loaded.
function read(): AdsConsent {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'granted' || v === 'denied' ? v : 'unset'
  } catch {
    return 'denied'
  }
}

export function useAdsConsent(): AdsConsent {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    read,
    () => 'denied',
  )
}

export function setAdsConsent(next: AdsConsent) {
  try {
    if (next === 'unset') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, next)
  } catch {
    // storage blocked
  }
  listeners.forEach((l) => l())
  // A script that already runs can only be removed by reloading the page.
  if (next !== 'granted' && document.getElementById('gtm')) window.location.reload()
}

type TagWindow = Window & { dataLayer?: Record<string, unknown>[] }

export function loadGoogleTag() {
  if (read() !== 'granted' || isPrivatePath(window.location.pathname) || document.getElementById('gtm')) return
  const w = window as TagWindow
  w.dataLayer = w.dataLayer ?? []
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const s = document.createElement('script')
  s.id = 'gtm'
  s.async = true
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`
  document.head.appendChild(s)
}

export type TagEvent = 'whatsapp_click' | 'generate_lead' | 'service_request' | 'sign_up'

/** Names the action only: no name, phone, email or request text is passed. */
export function pushTagEvent(event: TagEvent) {
  loadGoogleTag()
  if (document.getElementById('gtm')) (window as TagWindow).dataLayer?.push({ event })
}
