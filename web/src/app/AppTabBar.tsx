import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { Icon, type IconName } from '@/components/ui/Icon'

type Tab = { key: string; to: string; icon: IconName; ar: string; en: string }

/** Screens that fill the phone on their own: sign-in, sign-up and live calls. */
const NO_BAR =
  /^\/(login|register|register-otp|register-institution|forgot-password|reset-password|auth|complete-profile|teacher-apply|teacher-pending|institution-pending|owner-login|owner-otp|call|group-call|attend)(\/|$)/

const DASHBOARD = /^\/(student|teacher|institution|owner)(\/|$)/

function activeTab(path: string): string {
  if (path === '/') return 'home'
  if (/^\/courses?(\/|$)/.test(path)) return 'courses'
  if (/^\/(services?|quote)(\/|$)/.test(path)) return 'services'
  if (DASHBOARD.test(path)) return 'account'
  return 'more'
}

const TYPING =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="button"]), textarea, [contenteditable="true"]'

/** Floating glass bar: the current tab opens into a gold pill with its name. */
export function AppTabBar() {
  const { pathname } = useLocation()
  const { profile } = useAuth()
  const { lang, dir } = useLanguage()
  const [typing, setTyping] = useState(false)

  // The keyboard takes half the screen: give the rest to the form.
  useEffect(() => {
    const update = () => setTyping(!!document.activeElement?.matches(TYPING))
    const later = () => window.setTimeout(update, 60)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', later)
    return () => {
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', later)
    }
  }, [])

  const shown = !NO_BAR.test(pathname)
  useEffect(() => {
    document.documentElement.toggleAttribute('data-tabbar', shown)
  }, [shown])
  if (!shown) return null

  const tabs: Tab[] = [
    { key: 'home', to: '/', icon: 'home', ar: 'الرئيسية', en: 'Home' },
    { key: 'courses', to: '/courses', icon: 'graduation', ar: 'الدورات', en: 'Courses' },
    { key: 'services', to: '/services', icon: 'briefcase', ar: 'الخدمات', en: 'Services' },
    { key: 'account', to: profile ? `/${profile.role}` : '/login', icon: 'user', ar: 'حسابي', en: 'Account' },
    { key: 'more', to: '/more', icon: 'menu', ar: 'المزيد', en: 'More' },
  ]
  const active = activeTab(pathname)
  const index = tabs.findIndex((tab) => tab.key === active)

  return (
    <nav
      dir={dir}
      aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}
      className="app-tabbar"
      data-hidden={typing || undefined}
      style={{ '--i': index, '--n': tabs.length } as CSSProperties}
    >
      <span aria-hidden="true" className="app-tabbar-pill" />
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          to={tab.to}
          aria-label={lang === 'ar' ? tab.ar : tab.en}
          aria-current={tab.key === active ? 'page' : undefined}
          onClick={(e) => {
            if (pathname !== tab.to) return
            e.preventDefault()
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        >
          <Icon name={tab.icon} size={22} />
          <span className="app-tabbar-label">{lang === 'ar' ? tab.ar : tab.en}</span>
        </Link>
      ))}
    </nav>
  )
}
