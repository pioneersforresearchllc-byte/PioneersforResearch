import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { AuthCard, FieldError, PasswordInput, inputClass } from '@/components/AuthCard'
import { useLanguage } from '@/lib/i18n'
import {
  clearAbandonedSignup,
  fnErrorBody,
  isUsernameConflict,
  isUsernameTaken,
  isValidUsername,
  reportSiteError,
  requestSignupOtp,
} from '@/lib/authHelpers'
import { useAuth } from '@/context/AuthContext'
import { GoogleButton } from '@/components/GoogleButton'
import { googleSignInAvailable } from '@/lib/platform'
import { AgreeTerms } from '@/components/AgreeTerms'
import { recordTermsAcceptance } from '@/lib/legal'

const MAX_CV_FILE_BYTES = 10 * 1024 * 1024
const ALLOWED_CV_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

export function TeacherApplyPage() {
  const navigate = useNavigate()
  const { t, lang } = useLanguage()
  const ar = lang === 'ar'
  const { session, profile, refreshProfile } = useAuth()
  // Back from "Apply with Google": signed in, no profile yet, Google account.
  const googleMode =
    !!session &&
    !profile &&
    (session.user.identities ?? []).some((i) => i.provider === 'google')
  const googleName =
    (session?.user.user_metadata?.full_name as string | undefined) || (session?.user.user_metadata?.name as string | undefined) || ''
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  // Prefill once the Google session is known.
  useEffect(() => {
    if (!googleMode) return
    setEmail(session!.user.email ?? '')
    setName((n) => n || googleName)
  }, [googleMode, session, googleName])
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [qualification, setQualification] = useState('')
  const [years, setYears] = useState('')
  const [cv, setCv] = useState('')
  const [cvFile, setCvFile] = useState<File | null>(null)
  const [honeypot, setHoneypot] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [showForgotLink, setShowForgotLink] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleCvFile = (file: File | null) => {
    setError('')
    if (!file) {
      setCvFile(null)
      return
    }
    if (!ALLOWED_CV_TYPES.includes(file.type)) {
      setError(t('teacherApply.fileTypeError'))
      return
    }
    if (file.size > MAX_CV_FILE_BYTES) {
      setError(t('teacherApply.fileSizeError'))
      return
    }
    setCvFile(file)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setShowForgotLink(false)
    if (honeypot) return

    if (
      !name.trim() ||
      !email.trim() ||
      !username.trim() ||
      (!googleMode && !password) ||
      !specialty.trim() ||
      !qualification.trim() ||
      !cv.trim()
    ) {
      setError(t('teacherApply.requiredFields'))
      return
    }
    if (!googleMode && password.length < 8) {
      setError(t('teacherApply.passwordLength'))
      return
    }
    if (!isValidUsername(username.trim())) {
      setError(t('register.usernameInvalid'))
      return
    }
    if (!agreed) {
      setError(t('register.mustAgree'))
      return
    }

    setBusy(true)
    try {
      if (await isUsernameTaken(username.trim())) {
        setError(t('register.usernameTaken'))
        return
      }

      let userId: string
      if (googleMode) {
        // Signed in with Google already: Google verified the email, so no
        // password and no email code — the server checks the same thing.
        userId = session!.user.id
      } else {
        let signUpData: Awaited<ReturnType<typeof supabase.auth.signUp>>['data']
        let signUpErr: Awaited<ReturnType<typeof supabase.auth.signUp>>['error']
        ;({ data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        }))

        if (signUpErr?.message === 'User already registered') {
          // Real account, or an application abandoned before OTP (ghost auth
          // user). Clear the abandoned one; only a real profile blocks reuse.
          const reset = await clearAbandonedSignup(email.trim(), password)
          if (reset === 'pending') {
            setError(t('register.signupPending'))
            return
          }
          if (reset === 'in_use') {
            setError(t('teacherApply.emailInUse'))
            setShowForgotLink(true)
            return
          }
          ;({ data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email: email.trim(),
            password,
          }))
        }

        if (signUpErr || !signUpData.user) {
          await reportSiteError('signup', `teacher: ${signUpErr?.message ?? 'no user'}`, email.trim())
          setError(t('teacherApply.genericError'))
          return
        }
        userId = signUpData.user.id
      }

      // Private bucket — path is scoped to the applicant's own user id, and
      // only they or a verified owner can read it back (see storage RLS).
      let cvFileUrl: string | null = null
      if (cvFile) {
        const path = `${userId}/${Date.now()}-${cvFile.name}`
        const { error: uploadErr } = await supabase.storage.from('teacher-cv-documents').upload(path, cvFile)
        if (uploadErr) {
          setError(t('teacherApply.cvUploadError'))
          return
        }
        cvFileUrl = path
      }

      const profilePayload = {
        user_id: userId,
        role: 'teacher' as const,
        name: name.trim(),
        username: username.trim(),
        specialty: specialty.trim(),
        qualification: qualification.trim(),
        years_experience: Number(years) || 0,
        cv_text: cv.trim(),
        cv_file_url: cvFileUrl,
      }

      if (googleMode) {
        const { data: profileData, error: profileErr } = await supabase.functions.invoke('create-profile', {
          body: profilePayload,
        })
        if (profileErr || (profileData as { error?: string } | null)?.error) {
          const body = await fnErrorBody(profileErr)
          if (isUsernameConflict(body)) {
            setError(t('register.usernameTaken'))
            return
          }
          await reportSiteError('signup_profile', `teacher google: ${String(body?.error ?? profileErr?.message)}`, email.trim(), userId)
          setError(t('teacherApply.genericError'))
          return
        }
        await recordTermsAcceptance(userId).catch(() => undefined)
        await refreshProfile()
        navigate('/teacher-pending')
        return
      }

      const otpResult = await requestSignupOtp(email.trim(), userId)
      if (otpResult.kind === 'invalidEmail') {
        setError(t('teacherApply.invalidEmail'))
        return
      }

      if (otpResult.kind === 'autoVerified') {
        const { data: profileData, error: profileErr } = await supabase.functions.invoke('create-profile', {
          body: profilePayload,
        })
        if (profileErr || (profileData as { error?: string } | null)?.error) {
          setError(t('teacherApply.genericError'))
          return
        }
        await recordTermsAcceptance(userId).catch(() => undefined)
        navigate('/teacher-pending')
        return
      }

      navigate('/register-otp', {
        state: {
          email: email.trim(),
          profilePayload,
          acceptedTerms: true,
          successRoute: '/teacher-pending',
          devCode: otpResult.kind === 'sent' ? otpResult.devCode : null,
        },
      })
    } finally {
      setBusy(false)
    }
  }

  // Already signed in with an account: one email = one account, so explain
  // instead of showing a form that would try to create a second one.
  if (session && profile) {
    const msg =
      profile.role === 'teacher'
        ? profile.status === 'active'
          ? ar ? 'حسابك كمدرّب مفعّل بالفعل.' : 'Your trainer account is already active.'
          : profile.status === 'rejected'
            ? t('login.teacherRejected')
            : ar ? 'طلب انضمامك موجود وقيد المراجعة — سنفعّل حسابك بعد الموافقة.' : 'Your application is already under review.'
        : ar
          ? `أنت مسجّل دخول بحساب ${profile.role === 'student' ? 'طالب' : 'آخر'} (@${profile.username}). للتقديم كمدرّب سجّل خروجك وقدّم بإيميل مختلف، أو تواصل معنا لتحويل حسابك.`
          : `You're signed in as @${profile.username}. To apply as a trainer, sign out and apply with another email, or contact us to convert your account.`
    return (
      <AuthCard width={480}>
        <div className="text-center">
          <div className="font-heading mb-3 text-xl font-bold text-navy">{t('teacherApply.title')}</div>
          <p className="mb-5 text-[14px] leading-7 text-muted">{msg}</p>
          <Link
            to={profile.role === 'teacher' ? '/teacher-pending' : `/${profile.role === 'owner' ? 'owner' : profile.role}`}
            className="inline-block rounded-md bg-navy px-6 py-2.5 text-[14px] text-white no-underline hover:bg-navy-hover"
          >
            {ar ? 'متابعة' : 'Continue'}
          </Link>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard width={480}>
      <div className="mb-6 text-center">
        <div className="font-heading text-xl font-bold text-navy">{t('teacherApply.title')}</div>
        <div className="mt-1.5 text-sm text-muted">{t('teacherApply.subtitle')}</div>
      </div>

      {googleMode ? (
        <div className="mb-4 rounded-lg border border-success/30 bg-success-bg px-3.5 py-2.5 text-[13px] text-success">
          {ar
            ? `✓ تم ربط حساب Google (${session?.user.email ?? ''}) — أكمل بيانات طلب الانضمام، ولا تحتاج كلمة مرور.`
            : `✓ Google account linked (${session?.user.email ?? ''}) — complete your application; no password needed.`}
        </div>
      ) : (
        !session && googleSignInAvailable() && (
          <>
            <div className="mb-4">
              <GoogleButton next="/teacher-apply" label={ar ? 'التقديم بحساب Google' : 'Apply with Google'} />
            </div>
            <div className="mb-4 flex items-center gap-3 text-[12px] text-faint">
              <div className="h-px flex-1 bg-border" />
              {t('auth.or')}
              <div className="h-px flex-1 bg-border" />
            </div>
          </>
        )
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <input
          type="text"
          placeholder={t('teacherApply.namePh')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
        <input
          type="email"
          placeholder={t('teacherApply.emailPh')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          readOnly={googleMode}
          className={`${inputClass} ${googleMode ? 'bg-bg-soft text-muted' : ''}`}
        />
        <input
          type="text"
          placeholder={t('teacherApply.usernamePh')}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className={inputClass}
        />
        {!googleMode && (
          <PasswordInput
            autoComplete="new-password"
            placeholder={t('teacherApply.passwordPh')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        <input
          type="text"
          placeholder={t('teacherApply.specialtyPh')}
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          className={inputClass}
        />
        <input
          type="text"
          placeholder={t('teacherApply.qualificationPh')}
          value={qualification}
          onChange={(e) => setQualification(e.target.value)}
          className={inputClass}
        />
        <input
          type="number"
          min={0}
          placeholder={t('teacherApply.yearsPh')}
          value={years}
          onChange={(e) => setYears(e.target.value)}
          className={inputClass}
        />
        <textarea
          placeholder={t('teacherApply.cvPh')}
          value={cv}
          onChange={(e) => setCv(e.target.value)}
          rows={4}
          className={`${inputClass} resize-y font-[inherit]`}
        />
        <div>
          <label className="mb-1.5 block text-[13px] text-muted">{t('teacherApply.attachLabel')}</label>
          <input
            type="file"
            accept="application/pdf,.pdf,.doc,.docx"
            onChange={(e) => handleCvFile(e.target.files?.[0] ?? null)}
          />
          {cvFile && <div className="mt-1 text-[12.5px] text-navy">{cvFile.name}</div>}
        </div>
        <input
          type="text"
          name="website"
          autoComplete="off"
          tabIndex={-1}
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="absolute left-[-9999px] h-px w-px opacity-0"
        />
        <AgreeTerms checked={agreed} onChange={setAgreed} />
        <FieldError>{error}</FieldError>
        {showForgotLink && (
          <div className="-mt-2 text-[13px]">
            <Link to="/forgot-password" className="font-semibold text-navy no-underline">
              {t('teacherApply.forgotPasswordLink')}
            </Link>
          </div>
        )}
        <button
          type="submit"
          disabled={busy}
          className="btn-sheen rounded-md bg-navy py-3.25 text-[15px] font-semibold text-white transition-all hover:bg-navy-hover active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? '...' : t('teacherApply.submit')}
        </button>
      </form>

      <div className="mt-4 text-center">
        <Link to="/login" className="text-[13px] text-muted no-underline">
          {t('teacherApply.backToLogin')}
        </Link>
      </div>
    </AuthCard>
  )
}
