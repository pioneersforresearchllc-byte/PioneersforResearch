import { useEffect, useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n'
import { SITE_URL } from '@/seo/site'
import { normPath, staticMetaFor } from '@/seo/meta'

export { SITE_URL }
const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'

// Signed-in areas and one-off flow pages: never worth indexing. Certificate
// verify pages carry a person's name, so they stay out of search results too.
// (public/_headers sends the same noindex as an X-Robots-Tag header, for
// crawlers that do not run JavaScript.) Whole path segments only: a bare
// prefix test also caught the public /institutions and /teacher-apply pages.
const PRIVATE_PATH =
  /^\/(?:(?:student|teacher|owner|institution|call|group-call|attend|auth|owner-login|owner-otp|register-otp|complete-profile|reset-password|forgot-password|teacher-pending|institution-pending|my-requests)(?:\/|$)|verify\/)/

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

/** Absolute self-URL of a path, no query/hash, no trailing slash (except "/"). */
export function canonicalUrl(pathname: string): string {
  return SITE_URL + normPath(pathname)
}

/** True when the prerendered HTML (scripts/prerender.mjs) already carries the
 * structured data for the page now on screen. */
function hasPrerenderedJsonLd(): boolean {
  const path = normPath(window.location.pathname)
  return Array.from(document.head.querySelectorAll<HTMLScriptElement>('script[data-pr]')).some((el) => el.dataset.pr === path)
}

/**
 * Mounted once in App. On every route change it points the canonical link and
 * og:url at the current page and resets the robots tag. A layout effect, so it
 * runs before the pages' own useDocumentMeta effects, which may then override
 * robots (e.g. the 404 page's noindex).
 *
 * It also gives every static public route its title and description (from
 * seo/meta), in a passive effect: that runs after the previous page's
 * useDocumentMeta cleanup and before the new page's own useDocumentMeta, so a
 * page that sets its own still wins.
 */
export function SeoSync() {
  const { pathname } = useLocation()
  const { lang } = useLanguage()
  useLayoutEffect(() => {
    const url = canonicalUrl(pathname)
    upsertCanonical(url)
    upsertMeta('property', 'og:url', url)
    upsertMeta('name', 'robots', PRIVATE_PATH.test(pathname) ? 'noindex, nofollow' : DEFAULT_ROBOTS)
    // Structured data prerendered for the page the visitor landed on describes
    // that page only: drop it once the app has routed elsewhere.
    const path = normPath(pathname)
    document.head.querySelectorAll<HTMLScriptElement>('script[data-pr]').forEach((el) => {
      if (el.dataset.pr !== path) el.remove()
    })
  }, [pathname])
  useEffect(() => {
    const meta = staticMetaFor(pathname, lang)
    if (!meta) return
    document.title = meta.title
    upsertMeta('property', 'og:title', meta.title)
    upsertMeta('name', 'twitter:title', meta.title)
    upsertMeta('name', 'description', meta.description)
    upsertMeta('property', 'og:description', meta.description)
    upsertMeta('name', 'twitter:description', meta.description)
  }, [pathname, lang])
  return null
}

interface MetaOptions {
  /** Absolute image URL for link previews (WhatsApp, X, LinkedIn). */
  image?: string | null
  type?: 'website' | 'article'
  noindex?: boolean
}

/** Set the document <title>, meta description and their Open Graph / Twitter
 * copies for a page, restoring the previous values on unmount. Gives each SPA
 * route its own search snippet and link preview. */
export function useDocumentMeta(title: string, description?: string, opts: MetaOptions = {}) {
  const { image, type, noindex } = opts
  useEffect(() => {
    const prevTitle = document.title
    document.title = title

    const restore: (() => void)[] = []
    const set = (attr: 'name' | 'property', key: string, value: string) => {
      const prev = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)?.content
      upsertMeta(attr, key, value)
      if (prev != null) restore.push(() => upsertMeta(attr, key, prev))
    }

    set('property', 'og:title', title)
    set('name', 'twitter:title', title)
    if (description) {
      set('name', 'description', description)
      set('property', 'og:description', description)
      set('name', 'twitter:description', description)
    }
    if (image) {
      set('property', 'og:image', image)
      set('name', 'twitter:image', image)
    }
    if (type) set('property', 'og:type', type)
    // Not restored: SeoSync resets robots on the next route change.
    if (noindex) upsertMeta('name', 'robots', 'noindex, follow')

    return () => {
      document.title = prevTitle
      restore.forEach((fn) => fn())
    }
  }, [title, description, image, type, noindex])
}

/** Title and description of a static public route (seo/meta) in the current
 * language, applied with useDocumentMeta. */
export function useStaticPageMeta(path: string) {
  const { lang } = useLanguage()
  const meta = staticMetaFor(path, lang)
  useDocumentMeta(meta?.title ?? document.title, meta?.description)
}

/** Inject a JSON-LD structured-data block for as long as the page is mounted.
 * Skipped on the page the visitor landed on when its prerendered HTML already
 * holds the same data (avoids duplicate entities for search engines). */
export function useJsonLd(data: object | null | undefined) {
  const json = data ? JSON.stringify(data) : null
  useEffect(() => {
    if (!json || hasPrerenderedJsonLd()) return
    const el = document.createElement('script')
    el.type = 'application/ld+json'
    el.textContent = json
    document.head.appendChild(el)
    return () => el.remove()
  }, [json])
}
