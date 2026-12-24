import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n'
import { isPrivatePath, loadGoogleTag, setAdsConsent, useAdsConsent } from '@/lib/googleTag'

/** Bottom privacy notice on the public pages. Essential storage always runs;
 * the Google tag loads only after "accept". The choice is kept per browser and
 * can be changed from the footer. */
export function CookieConsent() {
  const { t, dir } = useLanguage()
  const { pathname } = useLocation()
  const consent = useAdsConsent()

  useEffect(() => {
    if (consent === 'granted') loadGoogleTag()
  }, [consent, pathname])

  if (consent !== 'unset' || isPrivatePath(pathname)) return null

  const button = 'rounded-md border border-navy px-5 py-2 text-[13px] font-semibold'
  return (
    <div
      dir={dir}
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-border bg-white/95 px-4 py-3.5 shadow-[0_-6px_24px_-12px_rgba(11,31,58,0.25)] backdrop-blur md:px-8"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 sm:flex-row sm:justify-between">
        <p className="text-[13px] leading-6 text-muted-2">
          {t('cookie.text')}{' '}
          <Link to="/privacy" className="font-semibold text-navy underline underline-offset-2">
            {t('cookie.learnMore')}
          </Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => setAdsConsent('denied')} className={`${button} bg-white text-navy hover:bg-bg-soft`}>
            {t('cookie.reject')}
          </button>
          <button type="button" onClick={() => setAdsConsent('granted')} className={`${button} bg-navy text-white hover:bg-navy-hover`}>
            {t('cookie.accept')}
          </button>
        </div>
      </div>
    </div>
  )
}
