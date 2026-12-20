import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { deleteMyAccount } from '@/lib/account'
import { arrivedInBulk, typedMatches } from '@/lib/typedConfirm'
import { EMAIL } from '@/lib/legalDocs'
import { Button } from '@/components/ui/Button'

/** What deletion removes and what stays: shown here and on /delete-account. */
export function DeletionFacts() {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const facts = ar
    ? [
        'يُحذف نهائيًا: ملفك الشخصي وصورتك وبيانات الدخول، واشتراكاتك في الدورات وتقدمك فيها، وواجباتك وشهاداتك. ولن تعمل بعدها روابط التحقق من الشهادات.',
        'يبقى محفوظًا: سجلات المدفوعات والفواتير والطلبات وما يثبت تنفيذ الخدمة وسجل الموافقات، للمدد المبيّنة في سياسة الخصوصية.',
        'رسائلك في المحادثات الجماعية والخاصة تبقى لدى الطرف الآخر دون اسمك.',
        'لا يمكن التراجع عن الحذف، ولا يترتب عليه استرداد أي مبلغ مدفوع.',
      ]
    : [
        'Deleted permanently: your profile, photo and sign-in details, your course enrollments and progress, your assignments and certificates. Certificate verification links stop working.',
        'Kept: payment, invoice and request records, proof of service delivery and your consent records, for the periods stated in the privacy policy.',
        'Messages you sent in chats stay with the other people in them, without your name.',
        'Deletion cannot be undone, and no payment is refunded because of it.',
      ]
  return (
    <ul className="list-disc space-y-1.5 ps-5 text-[13px] leading-6 text-muted-2">
      {facts.map((f) => (
        <li key={f}>{f}</li>
      ))}
    </ul>
  )
}

type Step = 'closed' | 'name' | 'company' | 'final'

/** One "type this text" step. Paste, drop and bulk autofill are refused on purpose. */
function TypeToConfirm({ label, expected, onMatch }: { label: string; expected: string; onMatch: (typed: string) => void }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const [typed, setTyped] = useState('')
  const [refused, setRefused] = useState(false)

  const refuse = (e: { preventDefault: () => void }) => {
    e.preventDefault()
    setRefused(true)
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (typedMatches(typed, expected)) onMatch(typed)
      }}
    >
      <label className="block text-[12.5px] font-semibold text-muted">
        {label}
        <span dir="auto" className="mt-1 block select-none text-[15px] text-navy" onCopy={refuse}>
          {expected}
        </span>
        <input
          dir="auto"
          autoFocus
          value={typed}
          onChange={(e) => {
            if (arrivedInBulk(typed, e.target.value)) return setRefused(true)
            setRefused(false)
            setTyped(e.target.value)
          }}
          onPaste={refuse}
          onDrop={refuse}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          className="mt-1.5 block w-full max-w-sm rounded-md border border-border px-3.5 py-2.5 text-[14px] font-normal text-navy"
        />
      </label>
      {refused && (
        <div role="alert" className="mt-2 text-[13px] text-error">
          {ar ? 'اللصق غير متاح هنا. اكتب النص بنفسك.' : 'Pasting is not available here. Please type the text.'}
        </div>
      )}
      <Button type="submit" variant="primary" className="mt-4" disabled={!typedMatches(typed, expected)}>
        {ar ? 'متابعة' : 'Continue'}
      </Button>
    </form>
  )
}

/**
 * Own name first, then the platform's name, each on its own step, then a last
 * button. Keep it at that: Apple rejects apps that make deletion needlessly hard.
 */
export function DeleteAccountCard({ name }: { name: string }) {
  const { signOut } = useAuth()
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const company = ar ? 'الرواد' : 'Pioneers'
  const queryClient = useQueryClient()
  const [step, setStep] = useState<Step>('closed')
  const [typedName, setTypedName] = useState('')
  const [typedCompany, setTypedCompany] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const cancel = () => {
    setStep('closed')
    setTypedName('')
    setTypedCompany('')
    setError('')
  }

  const remove = async () => {
    setBusy(true)
    setError('')
    try {
      await deleteMyAccount({ name: typedName, company: typedCompany })
    } catch {
      setError(
        ar
          ? `تعذّر حذف الحساب. حاول مرة أخرى، أو راسلنا على ${EMAIL}.`
          : `Could not delete the account. Try again, or write to ${EMAIL}.`,
      )
      setBusy(false)
      return
    }
    // The session belongs to a user that no longer exists: clear it locally.
    await signOut().catch(() => {})
    queryClient.clear()
    window.location.replace('/')
  }

  return (
    <div className="rounded-xl border border-border bg-white p-5 md:p-6 lg:col-span-3">
      <div className="mb-2 text-[14px] font-semibold text-navy">{ar ? 'حذف الحساب' : 'Delete account'}</div>
      {step === 'closed' ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] leading-6 text-muted">
            {ar ? 'يحذف حسابك وبياناتك الشخصية نهائيًا.' : 'Permanently deletes your account and personal data.'}
          </p>
          <Button variant="outline" onClick={() => setStep('name')}>
            {ar ? 'حذف حسابي' : 'Delete my account'}
          </Button>
        </div>
      ) : (
        <>
          <DeletionFacts />
          <div className="mt-4">
            {step === 'name' && (
              <TypeToConfirm
                key="name"
                label={ar ? 'الخطوة 1 من 2: اكتب اسمك كما يظهر هنا' : 'Step 1 of 2: type your name as shown'}
                expected={name}
                onMatch={(typed) => {
                  setTypedName(typed)
                  setStep('company')
                }}
              />
            )}
            {step === 'company' && (
              <TypeToConfirm
                key="company"
                label={ar ? 'الخطوة 2 من 2: اكتب اسم الشركة كما يظهر هنا' : 'Step 2 of 2: type the company name as shown'}
                expected={company}
                onMatch={(typed) => {
                  setTypedCompany(typed)
                  setStep('final')
                }}
              />
            )}
            {step === 'final' && (
              <>
                <p className="mb-3 text-[13.5px] font-semibold text-navy">
                  {ar ? 'سيُحذف حسابك الآن ولا يمكن استعادته.' : 'Your account will be deleted now and cannot be restored.'}
                </p>
                <Button variant="danger" loading={busy} onClick={() => void remove()}>
                  {ar ? 'حذف الحساب نهائيًا' : 'Delete permanently'}
                </Button>
              </>
            )}
          </div>
          <Button variant="ghost" className="mt-2" disabled={busy} onClick={cancel}>
            {ar ? 'إلغاء' : 'Cancel'}
          </Button>
          {error && <div role="alert" className="mt-3 text-[13px] text-error">{error}</div>}
        </>
      )}
    </div>
  )
}
