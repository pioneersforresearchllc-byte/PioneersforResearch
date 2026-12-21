import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { fetchSiteContent, resolveWhatsapp, useContentText } from '@/lib/content'
import { useStaticPageMeta } from '@/lib/useDocumentMeta'
import { useCourses } from '@/pages/marketing/MarketingHome'
import { buttonClasses } from '@/components/ui/Button'
import { Icon, type IconName } from '@/components/ui/Icon'
import { Chevron, CourseRows, SectionHead, ServiceRows } from './lists'

const useTx = () => {
  const { lang } = useLanguage()
  return (ar: string, en: string) => (lang === 'ar' ? ar : en)
}

export function AppHome() {
  const tx = useTx()
  const ct = useContentText()
  const { t } = useLanguage()
  const { profile } = useAuth()
  const { data: courses } = useCourses()
  const teacher = profile?.role === 'teacher'
  const hasCourses = (courses ?? []).some((c) => c.kind === 'course' && !c.code_only)
  const firstName = profile?.name?.trim().split(/\s+/)[0]

  const quick: { to: string; icon: IconName; label: string }[] = [
    { to: '/quote', icon: 'clipboard', label: tx('عرض سعر', 'Get a quote') },
    { to: '/institutions', icon: 'building', label: tx('للمؤسسات', 'Institutions') },
    { to: '/cpd', icon: 'award', label: tx('التعليم المستمر', 'CPD') },
    { to: '/verify', icon: 'shield', label: tx('تحقق من شهادة', 'Verify') },
  ]

  return (
    <div className="app-screen">
      <section className="app-hero">
        <p className="text-[14px] font-semibold text-[#e0bb68]">
          {firstName ? tx(`مرحبًا، ${firstName}`, `Hello, ${firstName}`) : tx('تدريب · بحث · نشر', 'Train · Research · Publish')}
        </p>
        <h1 className="font-heading mt-1">{tx('بحثك يبدأ هنا', 'Your research starts here')}</h1>
        <p className="mt-2 line-clamp-3 text-[14.5px] leading-7 text-[#c4cede]">{ct('home.hero.subtitle')}</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {profile ? (
            <Link to={`/${profile.role}`} className={buttonClasses('gold', 'lg', 'app-btn')}>{tx('لوحة حسابي', 'My dashboard')}</Link>
          ) : (
            <Link to="/register" className={buttonClasses('gold', 'lg', 'app-btn')}>{t('nav.register')}</Link>
          )}
          {teacher ? (
            <Link to="/articles" className={buttonClasses('glass', 'lg', 'app-btn')}>{t('nav.resources')}</Link>
          ) : (
            <Link to="/services" className={buttonClasses('glass', 'lg', 'app-btn')}>{tx('تصفّح الخدمات', 'Our services')}</Link>
          )}
        </div>
      </section>

      <nav aria-label={tx('وصول سريع', 'Quick access')} className="grid grid-cols-4 gap-2">
        {quick.map((q) => (
          <Link key={q.to} to={q.to} className="flex flex-col items-center gap-2 text-center text-[12.5px] font-semibold leading-5 text-navy no-underline">
            <span className="app-tile h-14"><Icon name={q.icon} size={24} /></span>
            {q.label}
          </Link>
        ))}
      </nav>

      {!teacher && (
        <section>
          <SectionHead title={tx('خدماتنا', 'Our services')} to="/services" />
          <ServiceRows limit={3} />
        </section>
      )}
      {!teacher && hasCourses && (
        <section>
          <SectionHead title={tx('الدورات', 'Courses')} to="/courses" />
          <CourseRows kind="course" limit={3} open />
        </section>
      )}

      <Link to="/contact" className="app-card flex items-center gap-3.5 p-4 no-underline">
        <span className="app-tile"><Icon name="message" size={22} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold text-navy">{tx('تحتاج مساعدة؟', 'Need help?')}</span>
          <span className="text-[13.5px] text-muted">{tx('راسل فريق الرواد', 'Message the Pioneers team')}</span>
        </span>
        <Chevron />
      </Link>
    </div>
  )
}

export function AppCourses() {
  const tx = useTx()
  const { data } = useCourses()
  useStaticPageMeta('/courses')
  return (
    <div className="app-screen">
      <section>
        <h1 className="font-heading mb-3 text-navy">{tx('دوراتنا التدريبية', 'Our courses')}</h1>
        <CourseRows kind="course" />
      </section>
      {(data ?? []).some((c) => c.kind === 'program') && (
        <section>
          <SectionHead title={tx('البرامج', 'Programs')} />
          <CourseRows kind="program" />
        </section>
      )}
    </div>
  )
}

export function AppServices() {
  const tx = useTx()
  useStaticPageMeta('/services')
  return (
    <div className="app-screen">
      <section>
        <h1 className="font-heading text-navy">{tx('خدماتنا البحثية', 'Our research services')}</h1>
        <p className="mb-4 mt-1 text-[14.5px] leading-7 text-muted">
          {tx('اختر خدمة لترى ما تشمله وتطلبها.', 'Pick a service to see what it covers and request it.')}
        </p>
        <ServiceRows />
      </section>
      <Link to="/quote" className={buttonClasses('gold', 'lg', 'w-full')}>{tx('اطلب عرض سعر', 'Request a quote')}</Link>
    </div>
  )
}

const ROW = 'flex min-h-13 w-full items-center gap-3.5 px-4 py-2 text-start text-[15.5px] font-semibold no-underline'

function Row({ to, href, icon, children, danger }: { to?: string; href?: string; icon: IconName; children: ReactNode; danger?: boolean }) {
  const cls = `${ROW} ${danger ? 'text-error' : 'text-navy'}`
  const inner = (
    <>
      <Icon name={icon} size={20} className={danger ? '' : 'text-accent'} />
      <span className="min-w-0 flex-1">{children}</span>
      <Chevron />
    </>
  )
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a>
  ) : (
    <Link to={to!} className={cls}>{inner}</Link>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="app-group-title">{title}</h2>
      <div className="app-card divide-y divide-border overflow-hidden">{children}</div>
    </section>
  )
}

/** Everything the site keeps in its menu and footer, legal pages included. */
export function AppMore() {
  const tx = useTx()
  const { t, toggleLang } = useLanguage()
  const { profile, signOut } = useAuth()
  const { data: content } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  const whatsapp = resolveWhatsapp(content)
  return (
    <div className="app-screen">
      {profile ? (
        <Link to={`/${profile.role}/account`} className="app-card flex items-center gap-3.5 p-4 no-underline">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="h-12 w-12 rounded-full object-cover" />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold text-[18px] font-bold text-ink">
              {(profile.name || '?').trim().charAt(0)}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[16px] font-bold text-navy">{profile.name}</span>
            <span className="text-[13.5px] text-muted">{tx('بيانات الحساب', 'Account settings')}</span>
          </span>
          <Chevron />
        </Link>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <Link to="/login" className={buttonClasses('gold', 'lg', 'app-btn')}>{t('nav.login')}</Link>
          <Link to="/register" className={buttonClasses('outline', 'lg', 'app-btn')}>{t('nav.register')}</Link>
        </div>
      )}

      <Group title={tx('استكشف', 'Explore')}>
        <Row to="/institutions" icon="building">{t('nav.institutions')}</Row>
        <Row to="/cpd" icon="award">{t('nav.cpd')}</Row>
        <Row to="/articles" icon="book">{t('nav.resources')}</Row>
        <Row to="/verify" icon="shield">{t('footer.verifyCert')}</Row>
        <Row to="/about" icon="users">{t('nav.about')}</Row>
      </Group>

      <Group title={tx('التواصل', 'Contact')}>
        <Row to="/contact" icon="mail">{tx('راسلنا', 'Send a message')}</Row>
        {whatsapp && <Row href={`https://wa.me/${whatsapp}`} icon="message">{tx('واتساب', 'WhatsApp')}</Row>}
      </Group>

      <Group title={tx('الإعدادات', 'Settings')}>
        <button type="button" onClick={toggleLang} className={`${ROW} text-navy`}>
          <Icon name="settings" size={20} className="text-accent" />
          <span className="flex-1">{tx('اللغة', 'Language')}</span>
          <span className="text-[14px] text-muted">{t('lang.toggle')}</span>
        </button>
        {profile && (
          <button type="button" onClick={() => void signOut()} className={`${ROW} text-navy`}>
            <Icon name="lock" size={20} className="text-accent" />
            <span className="flex-1">{t('shell.signOut')}</span>
          </button>
        )}
      </Group>

      <Group title={t('footer.legalTitle')}>
        <Row to="/terms" icon="file">{t('footer.terms')}</Row>
        <Row to="/privacy" icon="lock">{t('footer.privacy')}</Row>
        <Row to="/refund" icon="receipt">{t('footer.refund')}</Row>
        <Row to="/disclosure-policy" icon="info">{t('footer.disclosure')}</Row>
        <Row to="/delete-account" icon="trash" danger>{tx('حذف الحساب', 'Delete account')}</Row>
      </Group>

      <p className="px-2 text-center text-[12.5px] leading-6 text-muted">{t('footer.legal')}</p>
    </div>
  )
}
