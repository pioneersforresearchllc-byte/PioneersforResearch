import { Suspense } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n'
import { LogoLoader } from '@/components/LogoLoader'
import { ThemeToggle } from '@/components/ThemeToggle'
import { PageTransition } from '@/components/ui/motion'

const ROOTS = ['/', '/courses', '/services', '/more']

// Screen names for the header. First match wins.
const TITLES: [RegExp, string, string][] = [
  [/^\/courses$/, 'الدورات', 'Courses'],
  [/^\/services$/, 'الخدمات', 'Services'],
  [/^\/more$/, 'المزيد', 'More'],
  [/^\/course\//, 'تفاصيل الدورة', 'Course details'],
  [/^\/service\//, 'تفاصيل الخدمة', 'Service details'],
  [/^\/quote/, 'طلب عرض سعر', 'Request a quote'],
  [/^\/institutions/, 'للمؤسسات', 'For institutions'],
  [/^\/articles?/, 'الموارد', 'Resources'],
  [/^\/about/, 'من نحن', 'About us'],
  [/^\/contact/, 'تواصل معنا', 'Contact us'],
  [/^\/cpd\/guide/, 'دليل الاستخدام', 'User guide'],
  [/^\/cpd/, 'التعليم المستمر', 'CPD'],
  [/^\/verify/, 'التحقق من شهادة', 'Verify a certificate'],
  [/^\/terms/, 'الشروط والأحكام', 'Terms'],
  [/^\/privacy/, 'سياسة الخصوصية', 'Privacy'],
  [/^\/refund/, 'سياسة الاسترداد', 'Refund policy'],
  [/^\/disclosure-policy/, 'سياسة الإفصاح', 'Disclosure policy'],
  [/^\/delete-account/, 'حذف الحساب', 'Delete account'],
  [/^\/payment/, 'حالة الدفع', 'Payment status'],
]

/** Public pages inside the apps: a slim header, and no site menu, banner or footer. */
export function AppLayout() {
  const { lang, dir } = useLanguage()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const ar = lang === 'ar'
  const title = TITLES.find(([re]) => re.test(pathname))
  const back = () => {
    // `idx` is React Router's place in this visit's history.
    if ((window.history.state as { idx?: number } | null)?.idx) navigate(-1)
    else navigate('/', { replace: true })
  }

  return (
    <div dir={dir} lang={lang} className="site-root min-h-screen w-full bg-white text-navy">
      <header className="app-header ink-flip sticky top-0 z-30">
        {ROOTS.includes(pathname) ? (
          <img src="/logo.png" alt="" className="h-9 w-9 shrink-0" />
        ) : (
          <button type="button" onClick={back} aria-label={ar ? 'رجوع' : 'Back'} className="app-header-btn">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={ar ? 'm9 5 7 7-7 7' : 'm15 5-7 7 7 7'} />
            </svg>
          </button>
        )}
        <span className="font-heading min-w-0 flex-1 truncate text-[17px] font-bold text-white">
          {title ? (ar ? title[1] : title[2]) : ar ? 'الرواد' : 'Pioneers'}
        </span>
        <ThemeToggle className="app-header-btn border-transparent text-white/80" />
      </header>
      <main className="app-main">
        <PageTransition>
          <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center"><LogoLoader /></div>}>
            <Outlet />
          </Suspense>
        </PageTransition>
      </main>
    </div>
  )
}
