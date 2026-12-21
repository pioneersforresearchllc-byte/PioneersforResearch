import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/profile'
import { resolveLoginEmail } from '@/lib/authHelpers'
import { continueOwnerLogin } from '@/lib/ownerLogin'
import { AuthCard, FieldError, PasswordInput, inputClass } from '@/components/AuthCard'
import { GoogleButton } from '@/components/GoogleButton'
import { googleSignInAvailable } from '@/lib/platform'
import { Button } from '@/components/ui/Button'
import { useLanguage } from '@/lib/i18n'
import { safeInternalPath } from '@/lib/safePath'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { t, lang } = useLanguage()
  const [role, setRole] = useState<'student' | 'teacher' | 'institution' | 'owner'>('student')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const passwordResetDone = !!(location.state as { passwordResetDone?: boolean } | null)?.passwordResetDone
  // A safe internal path to return to after login (e.g. from an emailed link).
  const rawRedirect = new URLSearchParams(location.search).get('redirect')
  const redirect = safeInternalPath(rawRedirect)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!identifier.trim() || !password) {
      setError(t('login.fillFields'))
      return
    }
    setBusy(true)
    try {
      const lookup = await resolveLoginEmail(identifier.trim(), password)
      if ('error' in lookup) {
        setError(t(lookup.error === 'rate_limited' ? 'login.rateLimited' : 'login.wrongCreds'))
        return
      }

      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: lookup.email,
        password,
      })
      if (signInErr || !data.user) {
        setError(t('login.wrongCreds'))
        return
      }

      const { data: profileRow, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle()
      const profile = profileRow as Profile | null
      if (!profile) {
        // No row (and no error) = a signup abandoned before the email code;
        // registering again with this email clears it and starts fresh.
        setError(t(profileErr ? 'login.profileLoadFail' : 'login.signupIncomplete'))
        await supabase.auth.signOut()
        return
      }

      if (profile.suspended) {
        await supabase.auth.signOut()
        setError(t('login.suspended'))
        return
      }

      // An admin signing in here is carried into the admin flow (emailed code,
      // or straight in for a trusted device / SCFHS review account) instead of
      // being turned away — reviewers were given one login link for all roles.
      if (profile.role === 'owner') {
        const ok = await continueOwnerLogin(navigate, redirect)
        if (!ok) {
          await supabase.auth.signOut()
          setError(t('ownerLogin.otpSendError'))
        }
        return
      }

      // The tab is only a hint: every account is routed by its real role, so
      // picking the wrong tab never blocks a valid login.

      if (profile.role === 'teacher' && profile.status === 'pending') {
        navigate('/teacher-pending')
        return
      }
      if (profile.role === 'teacher' && profile.status === 'rejected') {
        await supabase.auth.signOut()
        setError(t('login.teacherRejected'))
        return
      }

      void supabase.from('login_events').insert({ user_id: data.user.id })

      if (profile.role === 'institution') {
        navigate(profile.status === 'active' ? (redirect ?? '/institution') : '/institution-pending')
        return
      }

      navigate(redirect ?? (profile.role === 'student' ? '/student' : '/teacher'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard>
      <div className="mb-7 text-center">
        <img src="/logo.png" alt="" className="mx-auto mb-3 h-14 w-14" />
        <div className="font-heading text-xl font-bold text-navy">{lang === 'en' ? 'Pioneers Consulting for Training and Research' : 'الرواد الاستشارية للتدريب والأبحاث'}</div>
        <div className="mt-1.5 text-sm text-muted">{t('login.title')}</div>
      </div>

      {passwordResetDone && (
        <div className="mb-5 rounded-md border border-success/30 bg-success/10 px-4 py-2.5 text-center text-[13.5px] text-success">
          {t('login.passwordResetDone')}
        </div>
      )}

      {googleSignInAvailable() && (
        <>
          <div className="mb-4">
            <GoogleButton />
          </div>
          <div className="mb-4 flex items-center gap-3 text-[12px] text-faint">
            <div className="h-px flex-1 bg-border" />
            {t('auth.or')}
            <div className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <div className="mb-5 flex rounded-lg bg-border-2 p-1">
        <button
          type="button"
          onClick={() => setRole('student')}
          className={`flex-1 rounded-md border-none py-2.25 text-[13.5px] font-semibold ${
            role === 'student' ? 'bg-navy text-white' : 'bg-transparent text-navy'
          }`}
        >
          {t('login.student')}
        </button>
        <button
          type="button"
          onClick={() => setRole('teacher')}
          className={`flex-1 rounded-md border-none py-2.25 text-[13.5px] font-semibold ${
            role === 'teacher' ? 'bg-navy text-white' : 'bg-transparent text-navy'
          }`}
        >
          {t('login.teacher')}
        </button>
        <button
          type="button"
          onClick={() => setRole('institution')}
          className={`flex-1 rounded-md border-none py-2.25 text-[13.5px] font-semibold ${
            role === 'institution' ? 'bg-navy text-white' : 'bg-transparent text-navy'
          }`}
        >
          {t('login.institution')}
        </button>
        {/* Admin / activities coordinator sign in on this same page (routed to
            the admin flow by role). The tab only makes that visible — reviewers
            looked for it. */}
        <button
          type="button"
          onClick={() => setRole('owner')}
          className={`flex-1 rounded-md border-none py-2.25 text-[13.5px] font-semibold ${
            role === 'owner' ? 'bg-navy text-white' : 'bg-transparent text-navy'
          }`}
        >
          {lang === 'ar' ? 'الإدارة' : 'Admin'}
        </button>
      </div>

      {role === 'owner' && (
        <div className="-mt-2 mb-4 rounded-md bg-bg-soft px-3 py-2 text-center text-[12.5px] leading-6 text-muted">
          {lang === 'ar'
            ? 'لمسؤول المنصة ومنسق الأنشطة. أدخل اسم المستخدم وكلمة المرور، وقد يُطلب رمز تحقق يصل إلى بريد الحساب.'
            : 'For the platform admin and activities coordinator. Enter your username and password; a verification code may be sent to the account email.'}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <input
          type="text"
          placeholder={t('login.identifierPh')}
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className={inputClass}
        />
        <PasswordInput
          autoComplete="current-password"
          placeholder={t('login.passwordPh')}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="-mt-1.5 text-left rtl:text-right">
          <Link to="/forgot-password" className="text-[13px] text-muted no-underline hover:text-navy">
            {t('login.forgotPassword')}
          </Link>
        </div>
        <FieldError>{error}</FieldError>
        <Button type="submit" loading={busy} fullWidth size="lg" className="mt-0.5">
          {t('login.submit')}
        </Button>
      </form>

      {role === 'teacher' && (
        <div className="mt-4 text-center text-[13.5px]">
          {t('login.notTeacherYet')}{' '}
          <Link to="/teacher-apply" className="font-semibold text-navy no-underline">
            {t('login.applyAsTeacher')}
          </Link>
        </div>
      )}

      {role === 'institution' && (
        <div className="mt-4 text-center text-[13.5px]">
          {t('login.notInstitutionYet')}{' '}
          <Link to="/register-institution" className="font-semibold text-navy no-underline">
            {t('login.registerInstitution')}
          </Link>
        </div>
      )}

      <div className="mt-4 text-center text-[13.5px] text-muted">
        {t('login.noAccountYet')}{' '}
        <Link to={redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : '/register'} className="font-semibold text-navy no-underline">
          {t('login.createAccount')}
        </Link>
      </div>
      <div className="mt-2.5 text-center">
        <Link to="/" className="text-[13px] text-muted no-underline">
          {t('login.backHome')}
        </Link>
      </div>
    </AuthCard>
  )
}
