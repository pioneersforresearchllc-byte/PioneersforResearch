import { setAdsConsent } from '@/lib/googleTag'
import { Suspense, useState } from 'react'
import { PageSkeleton } from '@/components/PageSkeleton'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { fetchSiteContent, resolveSocialLink, resolveWhatsapp } from '@/lib/content'
import { AnnouncementPopup } from '@/components/AnnouncementPopup'
import { WhatsAppFab } from '@/components/WhatsAppFab'
import { NationalDayCelebration } from '@/components/NationalDayCelebration'
import { PageTransition } from '@/components/ui/motion'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { GlassNav } from '@/components/GlassNav'
import { ThemeToggle } from '@/components/ThemeToggle'

const dashboardPathFor = (role: string) =>
  role === 'student'
    ? '/student'
    : role === 'teacher'
      ? '/teacher'
      : role === 'institution'
        ? '/institution'
        : '/owner'

const InstagramIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
  </svg>
)

const DiscordIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M20.317 4.369a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.211.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.369a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
  </svg>
)

const XIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
)

export function MarketingLayout() {
  const { session, profile } = useAuth()
  const { lang, dir, toggleLang, t } = useLanguage()
  const isTeacherSession = profile?.role === 'teacher'
  const [menuOpen, setMenuOpen] = useState(false)
  const { data: siteContent } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  const social = {
    instagram: resolveSocialLink(siteContent, 'social.instagram'),
    x: resolveSocialLink(siteContent, 'social.x'),
    discord: resolveSocialLink(siteContent, 'social.discord'),
  }
  const whatsapp = resolveWhatsapp(siteContent)

  const linkCls = 'relative z-10 rounded-full px-3 py-2 xl:px-2.5 min-[1400px]:px-3 text-white/75 no-underline transition-colors hover:text-white aria-[current=page]:text-white'
  const navLinks = (
    <>
      {!isTeacherSession && (
        <>
          <NavLink to="/services" className={linkCls} onClick={() => setMenuOpen(false)}>
            {t('nav.services')}
          </NavLink>
          <NavLink to="/courses" className={linkCls} onClick={() => setMenuOpen(false)}>
            {t('nav.courses')}
          </NavLink>
          <NavLink to="/cpd" className={linkCls} onClick={() => setMenuOpen(false)}>
            {t('nav.cpd')}
          </NavLink>
        </>
      )}
      <NavLink to="/institutions" className={linkCls} onClick={() => setMenuOpen(false)}>
        {t('nav.institutions')}
      </NavLink>
      <NavLink to="/articles" className={linkCls} onClick={() => setMenuOpen(false)}>
        {t('nav.resources')}
      </NavLink>
      <NavLink to="/about" className={linkCls} onClick={() => setMenuOpen(false)}>
        {t('nav.about')}
      </NavLink>
      <NavLink to="/contact" className={linkCls} onClick={() => setMenuOpen(false)}>
        {t('nav.contact')}
      </NavLink>
    </>
  )

  const authLinks = (
    <>
      <button
        onClick={toggleLang}
        className="rounded-full border border-white/15 px-3.5 py-2 text-[13px] text-white/80 hover:border-white/40 hover:text-white"
      >
        {t('lang.toggle')}
      </button>
      {session && profile ? (
        // Signed in: one unmistakable way back into the dashboard, with who you are.
        <Link
          to={dashboardPathFor(profile.role)}
          onClick={() => setMenuOpen(false)}
          className="group flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] py-1 pe-4 ps-1 text-[13.5px] font-semibold text-white no-underline transition-colors hover:border-white/35 hover:text-white"
        >
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-gold/70" />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-[14px] font-bold text-ink">
              {(profile.name || '?').trim().charAt(0)}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            {t('nav.myDashboard')}
          </span>
        </Link>
      ) : (
        <Link to="/login" className="rounded-full px-3.5 py-2 text-[14px] font-semibold text-white no-underline hover:text-gold-light" onClick={() => setMenuOpen(false)}>
          {t('nav.login')}
        </Link>
      )}
      {!isTeacherSession && (
        <>
          <Link to="/quote" onClick={() => setMenuOpen(false)} className={buttonClasses('gold', 'md')}>
            {t('quote.cta')}
          </Link>
          {/* Left out of the desktop bar where it would cut the company name short (the longer English bar, or under 1400px). */}
          <Link to="/book" onClick={() => setMenuOpen(false)} className={buttonClasses('glass', 'md', lang === 'en' ? 'xl:hidden' : 'xl:max-[1399px]:hidden')}>
            {t('book.cta')}
          </Link>
        </>
      )}
    </>
  )

  const brandMain = lang === 'en' ? 'Pioneers Consulting for Training and Research' : 'الرواد الاستشارية للتدريب والأبحاث'
  const brandSub = lang === 'en' ? 'الرواد الاستشارية للتدريب والأبحاث' : 'Pioneers Consulting for Training and Research'

  return (
    <div dir={dir} lang={lang} className="site-root min-h-screen w-full bg-white text-navy">
      <AnnouncementPopup />
      <NationalDayCelebration />
      <WhatsAppFab number={whatsapp} />
      {/* Dark frosted bar: reads as part of the ink heroes below it. */}
      <header className="ink-flip sticky top-0 z-30 border-b border-white/10 bg-ink/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:gap-4 md:px-10 xl:gap-3 xl:px-6 min-[1400px]:px-10">
          <Link to="/" className="flex min-w-0 items-center gap-2.5 no-underline">
            <img src="/logo.png" alt="" className="h-10 w-10 shrink-0 md:h-11 md:w-11" />
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="font-heading line-clamp-2 text-[12px] font-bold leading-[1.35] text-white min-[360px]:text-[13.5px] sm:line-clamp-1 sm:text-[15px] md:text-[17px]">{brandMain}</span>
              <span className="hidden truncate text-[10px] text-white/65 sm:block md:text-[11px]" dir={lang === 'en' ? 'rtl' : 'ltr'}>{brandSub}</span>
            </span>
          </Link>
          <GlassNav label={lang === 'en' ? 'Main' : 'القائمة الرئيسية'} lang={lang}>
            {navLinks}
          </GlassNav>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle className="border-white/15 text-white/80 hover:border-white/40 hover:text-white" />
            <div className="hidden items-center gap-2 whitespace-nowrap xl:flex">{authLinks}</div>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={lang === 'en' ? 'Menu' : 'القائمة'}
              aria-expanded={menuOpen}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 text-white xl:hidden"
            >
              <Icon name={menuOpen ? 'x' : 'menu'} size={18} />
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="fade-in flex max-h-[calc(100dvh-65px)] flex-col gap-4 overflow-y-auto overscroll-contain border-t border-white/10 px-4 py-4 xl:hidden">
            <nav aria-label={lang === 'en' ? 'Main' : 'القائمة الرئيسية'} className="flex flex-col gap-1 text-[15.5px]">{navLinks}</nav>
            <div className="flex flex-wrap items-center gap-3">{authLinks}</div>
          </div>
        )}
      </header>

      <PageTransition>
        {/* Pages are lazy chunks (App.tsx): keep header/footer up while one loads. */}
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </PageTransition>

      <footer className="ink-flip relative overflow-hidden bg-ink text-white">
        <div className="pointer-events-none absolute -top-24 h-72 w-72 rounded-full bg-gold/10 blur-[100px] ltr:right-0 rtl:left-0" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-2 md:px-16 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          {/* Brand */}
          <div>
            <Link to="/" className="mb-4 flex items-center gap-3 no-underline">
              <img src="/logo.png" alt="" className="h-12 w-12" />
              <span className="flex flex-col leading-tight">
                <span className="font-heading text-[18px] font-bold text-white">{brandMain}</span>
                <span className="text-[12px] text-white/60">{brandSub}</span>
              </span>
            </Link>
            <p className="mb-5 max-w-xs text-[13.5px] leading-7 text-white/65">{t('footer.about')}</p>
            <div className="flex items-center gap-2.5">
              {[
                { href: social.instagram, label: 'Instagram', icon: InstagramIcon },
                { href: social.x, label: 'X', icon: XIcon },
                { href: social.discord, label: 'Discord', icon: DiscordIcon },
              ]
                .filter((s) => s.href)
                .map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={s.label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 transition-colors hover:border-gold hover:text-gold"
                  >
                    {s.icon}
                  </a>
                ))}
            </div>
          </div>
          {/* Explore */}
          <div>
            <div className="mb-4 text-[14px] font-bold text-gold">{t('footer.explore')}</div>
            <ul className="flex flex-col text-[13.5px]">
              <li><Link to="/services" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('nav.services')}</Link></li>
              <li><Link to="/courses" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('nav.courses')}</Link></li>
              <li><Link to="/cpd" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('footer.cpd')}</Link></li>
              <li><Link to="/institutions" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('nav.institutions')}</Link></li>
              <li><Link to="/book" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('book.cta')}</Link></li>
              <li><Link to="/quote" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('quote.cta')}</Link></li>
              <li><Link to="/about" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('nav.about')}</Link></li>
              <li><Link to="/articles" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('nav.resources')}</Link></li>
            </ul>
          </div>
          {/* Legal & trust */}
          <div>
            <div className="mb-4 text-[14px] font-bold text-gold">{t('footer.legalTitle')}</div>
            <ul className="flex flex-col text-[13.5px]">
              <li><Link to="/terms" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('footer.terms')}</Link></li>
              <li><Link to="/privacy" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('footer.privacy')}</Link></li>
              <li><button type="button" onClick={() => setAdsConsent('unset')} className="inline-block py-1.5 text-white/70 hover:text-white">{t('cookie.settings')}</button></li>
              <li><Link to="/refund" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('footer.refund')}</Link></li>
              <li><Link to="/disclosure-policy" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('footer.disclosure')}</Link></li>
              <li><Link to="/verify" className="inline-block py-1.5 text-white/70 no-underline hover:text-white">{t('footer.verifyCert')}</Link></li>
            </ul>
          </div>
          {/* Contact */}
          <div>
            <div className="mb-4 text-[14px] font-bold text-gold">{t('nav.contact')}</div>
            <ul className="flex flex-col gap-1 text-[13.5px]">
              <li>
                <a href="mailto:support@pioneersresearch.com" className="flex items-center gap-2 py-1.5 text-white/75 no-underline hover:text-white">
                  <Icon name="mail" className="text-gold" /> support@pioneersresearch.com
                </a>
              </li>
              {whatsapp && (
                <li>
                  <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 py-1.5 text-white/75 no-underline hover:text-white">
                    <Icon name="phone" className="text-gold" /> <span dir="ltr">+{whatsapp}</span>
                  </a>
                </li>
              )}
              <li className="flex items-center gap-2 py-1.5 text-white/75">
                <Icon name="mapPin" className="text-gold" /> {t('footer.city')}
              </li>
            </ul>
            <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-3.5 py-2.5 text-[12.5px] text-white/90">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c9a24b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              {t('footer.licensed')}
            </div>
          </div>
        </div>
        {/* Legal identity — payment gateways (e.g. Moyasar) require it on the site. */}
        <div className="relative border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-[11.5px] leading-6 text-white/65 md:flex-row md:items-center md:justify-between md:px-16">
            <span>{t('footer.legal')}</span>
            <span className="shrink-0">{t('footer.copyright')}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
