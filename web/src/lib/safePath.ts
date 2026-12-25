/**
 * Returns `raw` only when it is a plain path on this site, such as
 * `/course/<id>` or `/student/billing?tab=2`; anything else gives `fallback`.
 *
 * A check like startsWith('/') && !startsWith('//') is not enough: browsers
 * read `/\evil.com` (and tab/newline tricks) as `//evil.com`, an outside site.
 * Used for every "return to" address read from the URL (login, signup, and the
 * return from Paylink), so a crafted link can never send a visitor elsewhere.
 */
const SAFE_PATH = /^\/(?![/\\])[\p{L}\p{N}\-._~/%]*(\?[\p{L}\p{N}\-._~%&=+/]*)?(#[\p{L}\p{N}\-._~%]*)?$/u

export function safeInternalPath(raw: string | null | undefined): string | null
export function safeInternalPath(raw: string | null | undefined, fallback: string): string
export function safeInternalPath(raw: string | null | undefined, fallback: string | null = null): string | null {
  if (!raw || !SAFE_PATH.test(raw)) return fallback
  return raw
}

/** The booking page, with the time chosen before sign-in (/book?at=…). */
export const isBookingPath = (path: string | null | undefined): path is string => !!path && /^\/book(\?at=\d+)?$/.test(path)
