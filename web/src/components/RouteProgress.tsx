import { useEffect, useState } from 'react'
import { useLoading } from '@/lib/routeProgress'
import { useLanguage } from '@/lib/i18n'

/**
 * Thin gold bar at the top of the window while a page is loading. Waits 250 ms
 * before showing, so quick navigations don't flicker; creeps to 85 % while
 * waiting, then fills and fades out.
 */
export function RouteProgress() {
  const loading = useLoading()
  const { dir } = useLanguage()
  const [phase, setPhase] = useState<'idle' | 'start' | 'run' | 'done'>('idle')

  useEffect(() => {
    if (loading) {
      const t = window.setTimeout(() => {
        setPhase('start')
        requestAnimationFrame(() => requestAnimationFrame(() => setPhase('run')))
      }, 250)
      return () => window.clearTimeout(t)
    }
    setPhase((p) => (p === 'idle' ? 'idle' : 'done'))
    const t = window.setTimeout(() => setPhase('idle'), 600)
    return () => window.clearTimeout(t)
  }, [loading])

  if (phase === 'idle') return null
  return (
    <div
      className={`route-bar is-${phase}`}
      style={{ transformOrigin: dir === 'rtl' ? 'right' : 'left' }}
      role="progressbar"
      aria-label={dir === 'rtl' ? 'جارٍ تحميل الصفحة' : 'Loading page'}
    />
  )
}
