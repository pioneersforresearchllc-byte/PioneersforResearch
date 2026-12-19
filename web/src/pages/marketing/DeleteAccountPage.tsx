import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { EMAIL } from '@/lib/legalDocs'
import { buttonClasses } from '@/components/ui/Button'
import { DeletionFacts } from '@/components/DeleteAccountCard'

/** Public address for deletion requests: Google Play asks for one that works without the app. */
export function DeleteAccountPage() {
  const { profile } = useAuth()
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="mb-3 font-heading text-2xl font-bold text-navy">
        {ar ? 'حذف حسابك في الرواد' : 'Delete your Pioneers account'}
      </h1>
      <p className="mb-5 text-[14px] leading-7 text-muted-2">
        {ar
          ? 'سجّل الدخول، وافتح صفحة «حسابي»، ثم اختر «حذف حسابي» في أسفل الصفحة.'
          : 'Sign in, open your account page, then choose "Delete my account" at the bottom.'}
      </p>
      <Link to={profile ? `/${profile.role}/account` : '/login'} className={buttonClasses('primary', 'md', 'mb-7')}>
        {profile ? (ar ? 'فتح صفحة حسابي' : 'Open my account page') : ar ? 'تسجيل الدخول' : 'Sign in'}
      </Link>
      <DeletionFacts />
      <p className="mt-6 text-[14px] leading-7 text-muted-2">
        {ar ? 'إن تعذّر عليك الدخول فأرسل طلب الحذف من بريدك المسجّل لدينا إلى ' : 'If you cannot sign in, send the request from your registered email to '}
        <a href={`mailto:${EMAIL}`} dir="ltr" className="font-semibold text-navy">{EMAIL}</a>.
      </p>
    </div>
  )
}
