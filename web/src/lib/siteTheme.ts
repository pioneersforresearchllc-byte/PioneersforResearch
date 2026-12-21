import { useLayoutEffect, useSyncExternalStore } from 'react'

// Light / dark look of the public site (marketing + sign-in pages). The whole
// page follows one theme; the colours live in index.css under
// html[data-site-theme]. Dashboards and calls never carry the attribute.
// index.html sets it before first paint with the same key and path rule, so
// keep the two in step.
export type SiteTheme = 'dark' | 'light'

const KEY = 'site-theme'
const UNTHEMED = /^\/(student|teacher|institution|owner|call|group-call|attend)(\/|$)|^\/verify\/./

function read(): SiteTheme {
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

let current: SiteTheme = read()
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

function commit(next: SiteTheme) {
  current = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // Private mode: the choice just lasts for this visit.
  }
  const root = document.documentElement
  if (root.dataset.siteTheme) root.dataset.siteTheme = next
  listeners.forEach((fn) => fn())
}

/** Current theme and a toggle (cross-fades where the browser supports it). */
export function useSiteTheme() {
  const theme = useSyncExternalStore(subscribe, () => current, (): SiteTheme => 'dark')
  const toggle = () => {
    const next = current === 'dark' ? 'light' : 'dark'
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if ('startViewTransition' in document && !still) document.startViewTransition(() => commit(next))
    else commit(next)
  }
  return { theme, toggle }
}

/** Puts the theme on <html> for public pages and takes it off elsewhere. */
export function useApplySiteTheme(pathname: string) {
  useLayoutEffect(() => {
    const root = document.documentElement
    if (UNTHEMED.test(pathname)) delete root.dataset.siteTheme
    else root.dataset.siteTheme = current
  }, [pathname])
}
