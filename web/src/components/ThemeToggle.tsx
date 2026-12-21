import { useLanguage } from '@/lib/i18n'
import { useSiteTheme } from '@/lib/siteTheme'

/** Sun / moon button that switches the whole public site between light and dark. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const { lang } = useLanguage()
  const { theme, toggle } = useSiteTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={lang === 'ar' ? 'المظهر الداكن' : 'Dark theme'}
      aria-pressed={dark}
      title={lang === 'ar' ? (dark ? 'التحويل إلى الفاتح' : 'التحويل إلى الداكن') : dark ? 'Switch to light' : 'Switch to dark'}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
          </>
        ) : (
          <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />
        )}
      </svg>
    </button>
  )
}
