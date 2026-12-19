import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { deleteMyAccount } from '@/lib/account'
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

export function DeleteAccountCard({ username }: { username: string }) {
  const { signOut } = useAuth()
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const matches = typed.trim().replace(/^@/, '').toLowerCase() === username.toLowerCase()

  const remove = async () => {
    setBusy(true)
    setError('')
    try {
      await deleteMyAccount(username)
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
      {!open ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] leading-6 text-muted">
            {ar ? 'يحذف حسابك وبياناتك الشخصية نهائيًا.' : 'Permanently deletes your account and personal data.'}
          </p>
          <Button variant="outline" onClick={() => setOpen(true)}>
            {ar ? 'حذف حسابي' : 'Delete my account'}
          </Button>
        </div>
      ) : (
        <>
          <DeletionFacts />
          <label className="mt-4 block text-[12.5px] font-semibold text-muted">
            {ar ? 'للتأكيد، اكتب اسم المستخدم: ' : 'To confirm, type your username: '}
            <span dir="ltr" className="text-navy">{username}</span>
            <input
              dir="ltr"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              className="mt-1.5 block w-full max-w-sm rounded-md border border-border px-3.5 py-2.5 text-[14px] font-normal text-navy"
            />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="danger" loading={busy} disabled={!matches} onClick={() => void remove()}>
              {ar ? 'حذف الحساب نهائيًا' : 'Delete permanently'}
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                setOpen(false)
                setTyped('')
                setError('')
              }}
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </Button>
          </div>
          {error && <div role="alert" className="mt-3 text-[13px] text-error">{error}</div>}
        </>
      )}
    </div>
  )
}
