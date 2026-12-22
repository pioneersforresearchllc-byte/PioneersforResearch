import { useSyncExternalStore } from 'react'

// Counts page chunks being fetched (App.tsx wraps every lazy page with
// trackLoad), so the gold bar can show while a tapped page is on its way, also
// when React keeps the old page on screen during the navigation.
let pending = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((fn) => fn())

export function trackLoad<T>(p: Promise<T>): Promise<T> {
  pending++
  emit()
  return p
    .then((m) => {
      sessionStorage.removeItem(RELOADED)
      return m
    }, reloadOnce)
    .finally(() => {
      pending--
      emit()
    })
}

// Right after a deploy a page chunk can fail to load (the browser holds an
// older page, or the new file has not reached every server yet). Instead of
// leaving a blank page, reload once to pick up the current files.
const RELOADED = 'chunk-reloaded'
function reloadOnce(err: unknown): never {
  if (!sessionStorage.getItem(RELOADED)) {
    sessionStorage.setItem(RELOADED, '1')
    window.location.reload()
  }
  throw err
}
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (e) => {
    if (sessionStorage.getItem(RELOADED)) return
    e.preventDefault()
    sessionStorage.setItem(RELOADED, '1')
    window.location.reload()
  })
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export const useLoading = () => useSyncExternalStore(subscribe, () => pending > 0, () => false)
