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
  return p.finally(() => {
    pending--
    emit()
  })
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export const useLoading = () => useSyncExternalStore(subscribe, () => pending > 0, () => false)
