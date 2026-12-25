import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { AuthCard, FieldError, inputClass } from '@/components/AuthCard'
import { isBookingPath } from '@/lib/safePath'
import { useLanguage } from '@/lib/i18n'
import { PhoneField } from '@/components/PhoneField'
import { normalizePhone, savePhone } from '@/lib/phone'
import { trackSignUp } from '@/lib/marketing'
import { fnErrorBody, isUsernameConflict, isValidUsername } from '@/lib/authHelpers'

/**
 * One-time step for a brand-new OAuth (Google) user who has a session but no
 * profile yet. Google gives us their email and name but not a username or
 * role, so we collect a username and a mobile number (both required) here and
 * create a student profile. Teachers
 * still go through the application form (we need their CV/credentials).
 */
export function CompleteProfilePage() {
  const navigate = useNavigate()
  const wanted = (useLocation().state as { next?: string } | null)?.next
  const studentHome = isBookingPath(wanted) ? wanted : '/student'
  const { session, profile, loading, refreshProfile } = useAuth()
  const { t, lang } = useLanguage()

  const googleName =
    (session?.user.user_metadata?.full_name as string | undefined) ||
    (session?.user.user_metadata?.name as string | undefined) ||
    ''

  const [name, setName] = useState(googleName)
  const [username, setUsername] = useState('')
  const [phoneCountry, setPhoneCountry] = useState('966')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading) return null
  if (!session) return <Navigate to="/login" replace />
  if (profile)
    return (
      <Navigate
        to={
          profile.role === 'teacher'
            ? '/teacher'
            : profile.role === 'owner'
              ? '/owner'
              : profile.role === 'institution'
                ? '/institution'
                : studentHome
        }
        replace
      />
    )

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!name.trim() || !username.trim() || !phoneNumber.trim()) {
      setError(t('completeProfile.fillFields'))
      return
    }
    const phone = normalizePhone(phoneCountry, phoneNumber)
    if (!phone) {
      setError(t('phone.invalid'))
      return
    }
    if (!isValidUsername(username.trim())) {
      setError(t('register.usernameInvalid'))
      return
    }
    setBusy(true)
    try {
      const { error: fnErr } = await supabase.functions.invoke('create-profile', {
        body: { user_id: session.user.id, role: 'student', name: name.trim(), username: username.trim() },
      })
      if (fnErr) {
        // 409 + Postgres unique-violation text when the username is taken.
        setError(isUsernameConflict(await fnErrorBody(fnErr)) ? t('completeProfile.usernameTaken') : t('completeProfile.genericError'))
        return
      }
      trackSignUp()
      // If this fails, PhoneGate asks for the number again before the dashboard opens.
      await savePhone(session.user.id, phone).catch(() => undefined)
      await refreshProfile()
      navigate(studentHome, { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard>
      <div className="mb-7 text-center">
        <div className="font-heading text-xl font-bold text-navy">{t('completeProfile.title')}</div>
        <div className="mt-1.5 text-sm text-muted">{t('completeProfile.subtitle')}</div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <input
          type="text"
          placeholder={t('completeProfile.namePh')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
        <input
          type="text"
          placeholder={t('completeProfile.usernamePh')}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className={inputClass}
        />
        <div>
          <PhoneField country={phoneCountry} number={phoneNumber} onCountry={setPhoneCountry} onNumber={setPhoneNumber} />
          <div className="mt-1.5 text-[12px] leading-5 text-muted">{t('phone.hint')}</div>
        </div>
        <FieldError>{error}</FieldError>
        <button
          type="submit"
          disabled={busy}
          className="btn-sheen rounded-md bg-navy py-3.25 text-[15px] font-semibold text-white transition-all hover:bg-navy-hover active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? '...' : t('completeProfile.submit')}
        </button>
      </form>

      {/* A trainer who pressed the plain Google button lands here — keep the
          Google session and switch to the application instead of becoming a student. */}
      <Link
        to="/teacher-apply"
        className="mt-4 block rounded-xl border border-gold/60 bg-gold/[0.07] px-4 py-3 text-center text-[13.5px] font-semibold text-navy no-underline hover:bg-gold/15"
      >
        {lang === 'ar' ? 'أنا مدرّب — قدّم طلب انضمام بنفس حساب Google' : 'I’m a trainer — apply with this Google account'}
      </Link>    </AuthCard>
  )
}
