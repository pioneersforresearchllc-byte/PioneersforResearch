import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Resets the scroll position to the top on every route change. Without it the
 * SPA keeps the previous scroll offset, so opening e.g. «طلب عرض سعر» from the
 * bottom of the home page landed the visitor on the quote form already scrolled
 * past it — they had to scroll back up to see it, which confused people.
 * In-page anchor links (URLs with a #hash) keep their own target.
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) return
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname, hash])
  return null
}
