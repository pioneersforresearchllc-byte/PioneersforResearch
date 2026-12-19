import { SITE_URL } from '@/seo/site'

/**
 * True only in the Android / iOS build (`npm run build:app`, i.e. Vite mode
 * "app"). It is a build-time constant, so the website bundle drops every
 * branch guarded by it. See MOBILE.md.
 */
export const IS_APP = import.meta.env.MODE === 'app'

/** Custom URL scheme the apps register; Google sign-in returns through it. */
export const APP_URL_SCHEME = 'com.pioneersresearch.app'

/**
 * Whether money may change hands on this screen. Apple (3.1.1) and Google Play
 * (Payments policy) forbid selling digital content such as courses through an
 * outside gateway, or pointing to one, so the apps show no checkout, bank
 * details or access codes: people use what they already have access to.
 */
export const PAYMENTS_HERE = !IS_APP

export function appPlatform(): 'web' | 'android' | 'ios' {
  if (!IS_APP || typeof window === 'undefined') return 'web'
  // Injected by the native shell before any page script runs.
  const native = (window as { Capacitor?: { getPlatform?: () => string } }).Capacitor
  const name = native?.getPlatform?.()
  return name === 'android' || name === 'ios' ? name : 'web'
}

/**
 * Google sign-in is hidden on iOS until "Sign in with Apple" exists: Apple
 * (4.8) rejects apps that offer only a third-party login.
 */
export function googleSignInAvailable(): boolean {
  return appPlatform() !== 'ios'
}

/**
 * Origin for links that leave this device (QR codes, invitations, certificate
 * checks). Inside the apps the page itself is served from "localhost", which
 * means nothing to anyone else.
 */
export function publicOrigin(): string {
  return IS_APP || typeof window === 'undefined' ? SITE_URL : window.location.origin
}
