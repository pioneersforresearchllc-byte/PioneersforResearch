import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import {
  cancelInvoice,
  createInvoice,
  deleteInvoice,
  listAllInvoices,
  listServiceTitles,
  listStudents,
  markInvoicePaid,
  receiptUrl,
  sendInvoiceEmail,
  sendInvoiceReminder,
  type StudentInvoice,
} from '@/lib/billing'
import { Price } from '@/components/Riyal'
import { LoadingState } from '@/components/LoadingState'
import { Icon } from '@/components/ui/Icon'
import { InvoiceWhatsappButton } from '@/components/InvoiceWhatsappButton'
import type { WhatsappInvoice } from '@/lib/invoiceWhatsapp'
import { invoiceNumber } from '@/lib/identity'
import { listAllPhones } from '@/lib/phone'

const field = 'w-full rounded-md border border-border px-3 py-2 text-[13.5px]'

const STATUS_KEY = {
  unpaid: 'billing.status.unpaid',
  submitted: 'billing.status.submitted',
  paid: 'billing.status.paid',
  cancelled: 'billing.status.cancelled',
} as const

type Phones = Map<string, string> | undefined

function CreateForm({ phones, onCreated }: { phones: Phones; onCreated: () => void }) {
  const { t } = useLanguage()
  const { data: students } = useQuery({ queryKey: ['students-list'], queryFn: listStudents })
  const { data: titles } = useQuery({ queryKey: ['service-titles'], queryFn: listServiceTitles })
  const [username, setUsername] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [issued, setIssued] = useState<{ inv: WhatsappInvoice; name?: string; userId?: string } | null>(null)

  const create = useMutation({
    // Create the invoice only — fast. The email is fired in the background
    // (onSuccess) so the UI never waits on the SMTP round-trip, which is slow
    // and can even report a false failure after actually delivering.
    mutationFn: async () => {
      const cents = Math.round((Number(amount) || 0) * 100)
      const student = (students ?? []).find((s) => s.username === username)
      const id = await createInvoice(username, title, description, cents)
      return { inv: { id, title, amount_cents: cents, status: 'unpaid' as const }, name: student?.name, userId: student?.id }
    },
    onMutate: () => setIssued(null),
    onSuccess: (created) => {
      setIssued(created)
      setUsername('')
      setTitle('')
      setDescription('')
      setAmount('')
      onCreated()
      void sendInvoiceEmail(created.inv.id)
    },
  })

  const valid = username.trim() && title.trim() && Number(amount) > 0

  return (
    <div className="rounded-xl border border-border-2 bg-bg-soft p-4">
      <div className="mb-3 text-[14px] font-bold text-navy">{t('ownerBilling.create')}</div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className="text-[12px] text-muted sm:col-span-2">
          {t('ownerBilling.student')}
          <select value={username} onChange={(e) => setUsername(e.target.value)} className={`${field} mt-1`}>
            <option value="">{t('ownerBilling.pickStudent')}</option>
            {(students ?? []).map((s) => (
              <option key={s.id} value={s.username}>
                {s.name} (@{s.username})
              </option>
            ))}
          </select>
        </label>
        <label className="text-[12px] text-muted sm:col-span-2">
          {t('ownerBilling.titleLabel')}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            list="invoice-title-options"
            placeholder={t('ownerBilling.titlePh')}
            className={`${field} mt-1`}
          />
          <datalist id="invoice-title-options">
            {(titles ?? []).map((tt) => (
              <option key={tt} value={tt} />
            ))}
          </datalist>
        </label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder={t('ownerBilling.descPh')} className={`${field} resize-y sm:col-span-2`} />
        <label className="text-[12px] text-muted">
          {t('ownerBilling.amount')}
          <input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} mt-1`} dir="ltr" />
        </label>
      </div>
      {create.isError && (
        <div className="mt-3 rounded-lg border border-error bg-error-bg px-3.5 py-2.5 text-[13px] font-semibold text-error">
          {t('ownerBilling.createError')}
        </div>
      )}
      {issued && (
        <div className="mt-3 rounded-lg border border-success bg-success-bg px-3.5 py-2.5 text-[13px] font-semibold text-success">
          {t('ownerBilling.issuedEmailed')} <span dir="ltr">{invoiceNumber(issued.inv.id)}</span>
          {phones && (
            <div className="mt-2">
              <InvoiceWhatsappButton inv={issued.inv} clientName={issued.name} phone={phones.get(issued.userId ?? '') ?? null} />
            </div>
          )}
        </div>
      )}
      <div className="mt-3 flex justify-end">
        <button
          disabled={!valid || create.isPending}
          onClick={() => create.mutate()}
          className="rounded-md bg-navy px-5 py-2 text-[13px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
        >
          {t('ownerBilling.send')}
        </button>
      </div>
    </div>
  )
}

function InvoiceRow({ inv, phones, onChanged }: { inv: StudentInvoice; phones: Phones; onChanged: () => void }) {
  const { t, lang } = useLanguage()
  const locale = lang === 'ar' ? 'ar-SA' : 'en-US'
  const pay = useMutation({ mutationFn: () => markInvoicePaid(inv.id), onSuccess: onChanged })
  const cancel = useMutation({ mutationFn: () => cancelInvoice(inv.id), onSuccess: onChanged })
  const remove = useMutation({ mutationFn: () => deleteInvoice(inv.id), onSuccess: onChanged })
  const [remindMsg, setRemindMsg] = useState('')
  const remind = useMutation({
    mutationFn: () => sendInvoiceReminder(inv.id),
    onSuccess: (r) => {
      const ar = lang === 'ar'
      const base =
        r.status === 'sent'
          ? ar ? '✓ تم الإرسال' : '✓ Sent'
          : r.status === 'partial'
            ? ar ? '✓ أُرسل جزئيًا' : '✓ Partly sent'
            : r.status === 'recent'
              ? ar ? 'أُرسل تذكير قبل أقل من ساعة' : 'Reminded less than an hour ago'
              : ar ? 'تعذر الإرسال' : 'Could not send'
      setRemindMsg(r.detail ? `${base} — ${r.detail}` : base)
      if (r.status === 'sent' || r.status === 'partial') onChanged()
    },
  })

  const viewReceipt = async () => {
    if (!inv.receipt_path) return
    const url = await receiptUrl(inv.receipt_path)
    if (url) window.open(url, '_blank', 'noopener')
  }

  return (
    <div className="rounded-lg border border-border-2 bg-white p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[14px] font-bold text-navy">{inv.title}</div>
          {inv.studentName && (
            <div className="mt-0.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-accent">
              <Icon name="user" />
              {inv.studentName}
              {inv.studentUsername && <span className="font-normal text-faint">@{inv.studentUsername}</span>}
            </div>
          )}
          <div className="text-[12px] text-muted">
            <span dir="ltr">{invoiceNumber(inv.id)}</span> · {t(STATUS_KEY[inv.status])} · <Price cents={inv.amount_cents} locale={locale} />
          </div>
          {inv.description && <div className="mt-0.5 text-[12px] text-muted">{inv.description}</div>}
          {inv.status === 'unpaid' && (
            <div className="mt-1 text-[11.5px] text-muted">
              {lang === 'ar' ? 'تذكيرات الدفع المرسلة' : 'Payment reminders sent'}: {inv.reminder_count ?? 0}
              {inv.last_reminded_at && (
                <>
                  {' · '}
                  {lang === 'ar' ? 'آخر تذكير' : 'Last'}: {new Date(inv.last_reminded_at).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}
                </>
              )}
              {remindMsg && <span className="ms-2 font-semibold text-accent">{remindMsg}</span>}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(inv.status === 'unpaid' || inv.status === 'cancelled') && (
            <button
              onClick={() =>
                confirm(lang === 'ar' ? `حذف الفاتورة «${inv.title}» نهائيًا؟ لا يمكن التراجع.` : `Permanently delete invoice "${inv.title}"? This can't be undone.`) &&
                remove.mutate()
              }
              disabled={remove.isPending}
              title={lang === 'ar' ? 'حذف نهائي' : 'Delete permanently'}
              className="rounded-md px-2 py-1 text-[11.5px] text-faint hover:bg-error-bg hover:text-error disabled:opacity-50"
            >
              {lang === 'ar' ? 'حذف' : 'Delete'}
            </button>
          )}
          {phones && <InvoiceWhatsappButton inv={inv} clientName={inv.studentName} phone={phones.get(inv.user_id) ?? null} />}
          {inv.receipt_path && (
            <button onClick={() => void viewReceipt()} className="rounded-md border border-border px-2.5 py-1 text-[11.5px] text-navy hover:bg-bg-soft">
              {t('ownerBilling.viewReceipt')}
            </button>
          )}
          {inv.status === 'unpaid' && (
            <button
              onClick={() => remind.mutate()}
              disabled={remind.isPending}
              className="rounded-md border border-gold bg-gold/10 px-2.5 py-1 text-[11.5px] font-semibold text-navy hover:bg-gold/20 disabled:opacity-50"
            >
              {remind.isPending ? '...' : lang === 'ar' ? 'تذكير الآن' : 'Remind now'}
            </button>
          )}
          {inv.status !== 'paid' && inv.status !== 'cancelled' && (
            <>
              <button
                onClick={() => pay.mutate()}
                disabled={pay.isPending}
                className="rounded-md bg-success px-3 py-1 text-[11.5px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {t('ownerBilling.confirmPaid')}
              </button>
              <button
                onClick={() => confirm(t('ownerBilling.confirmCancel')) && cancel.mutate()}
                className="rounded-md border border-error px-2.5 py-1 text-[11.5px] text-error hover:bg-error-bg"
              >
                {t('ownerBilling.cancel')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function OwnerBillingPage() {
  const { t } = useLanguage()
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['all-invoices'], queryFn: listAllInvoices })
  const { data: phones } = useQuery({ queryKey: ['admin-phones'], queryFn: listAllPhones })
  const refresh = () => void qc.invalidateQueries({ queryKey: ['all-invoices'] })

  return (
    <div>
      <div className="mb-1.5 font-heading text-xl font-bold text-navy">{t('ownerBilling.title')}</div>
      <div className="mb-5 text-[13.5px] text-muted">{t('ownerBilling.subtitle')}</div>

      <CreateForm phones={phones} onCreated={refresh} />

      <div className="mt-5 flex flex-col gap-2.5">
        {isLoading && <LoadingState />}
        {!isLoading && (data ?? []).length === 0 && <div className="text-[13px] text-muted">{t('ownerBilling.none')}</div>}
        {(data ?? []).map((inv) => (
          <InvoiceRow key={inv.id} inv={inv} phones={phones} onChanged={refresh} />
        ))}
      </div>
    </div>
  )
}
