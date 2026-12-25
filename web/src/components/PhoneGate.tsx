import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { getMyPhone, normalizePhone, savePhone } from '@/lib/phone'
import { PhoneField } from '@/components/PhoneField'

// Where an account is actually used: the dashboards, and the public pages that
// take orders. Everything else (home, articles, legal pages, payment return,
// certificate checks, live calls) stays open.
const GATED = /^\/(student|teacher|course|service|quote|book)(\/|$)/

/**
 * Students and teachers must have a contact (WhatsApp) number, however they
 * signed in. An account without one (typically Google sign-in) gets this
 * full-screen step, which can't be dismissed: save a number or go back to
 * the home page. The number is format-checked only, no code is sent. Owner/admin and institution
 * accounts are never asked. If the lookup itself fails (getMyPhone → undefined)
 * nobody is blocked.
 */
export function PhoneGate() {
  const { profile } = useAuth()
  const { pathname } = useLocation()
  const { lang, t } = useLanguage()
  const ar = lang === 'ar'
  const queryClient = useQueryClient()
  const applies =
    !!profile && !profile.suspended && (profile.role === 'student' || profile.role === 'teacher') && GATED.test(pathname)
  const { data: phone } = useQuery({
    queryKey: ['my-phone', profile?.id],
    enabled: applies,
    queryFn: () => getMyPhone(profile!.id),
    staleTime: Infinity,
  })
  const [country, setCountry] = useState('966')
  const [number, setNumber] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const open = applies && phone === null

  // The page behind must not be reachable by keyboard or scroll while this is up.
  useEffect(() => {
    if (!open) return
    const root = document.getElementById('root')
    const overflow = document.body.style.overflow
    root?.setAttribute('inert', '')
    document.body.style.overflow = 'hidden'
    return () => {
      root?.removeAttribute('inert')
      document.body.style.overflow = overflow
    }
  }, [open])

  if (!open) return null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const digits = normalizePhone(country, number)
    if (!digits) {
      setError(t('phone.invalid'))
      return
    }
    setBusy(true)
    try {
      await savePhone(profile!.id, digits)
      queryClient.setQueryData(['my-phone', profile!.id], digits)
    } catch {
      setError(ar ? 'تعذّر الحفظ، حاول مجددًا.' : 'Could not save, please try again.')
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <div
      dir={ar ? 'rtl' : 'ltr'}
      lang={lang}
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-gate-title"
      className="fixed inset-0 z-[90] flex overflow-y-auto bg-navy/80 p-4 backdrop-blur-sm"
    >
      <form onSubmit={(e) => void submit(e)} className="m-auto w-full max-w-md rounded-xl border border-border bg-white p-5 shadow-2xl md:p-6">
        <h2 id="phone-gate-title" className="font-heading text-[18px] font-bold text-navy">
          {ar ? 'رقم الجوال مطلوب' : 'Mobile number required'}
        </h2>
        <p className="mt-1.5 mb-4 text-[13px] leading-6 text-muted">
          {ar ? 'أدخل رقم جوالك للمتابعة إلى حسابك. ' : 'Enter your mobile number to continue to your account. '}
          {t('phone.hint')}
        </p>
        <PhoneField country={country} number={number} onCountry={setCountry} onNumber={setNumber} />
        {error && (
          <div role="alert" className="mt-2 rounded-lg bg-error-bg px-3 py-2 text-[12px] text-error">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={busy || !number.trim()}
          className="mt-4 w-full rounded-md bg-navy py-3 text-[14px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
        >
          {busy ? '...' : ar ? 'حفظ ومتابعة' : 'Save and continue'}
        </button>
        <Link to="/" className="mt-3 block text-center text-[13px] text-muted no-underline hover:text-navy">
          {ar ? 'الرجوع للرئيسية' : 'Back to home'}
        </Link>
      </form>
    </div>,
    document.body,
  )
}
