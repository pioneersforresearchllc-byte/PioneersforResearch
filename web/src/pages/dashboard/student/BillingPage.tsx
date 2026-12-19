import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import { useAuth } from '@/context/AuthContext'
import { cardPaymentsOn, fetchSiteContent } from '@/lib/content'
import { cardPaymentError, startCardPayment } from '@/lib/payments'
import { getMyPhone } from '@/lib/phone'
import { listMyInvoices, submitReceipt, type StudentInvoice } from '@/lib/billing'
import { InvoiceDocument } from '@/components/InvoiceDocument'
import { PaymentAck } from '@/components/Consent'
import { recordConsent } from '@/lib/legal'
import { LoadingState } from '@/components/LoadingState'

const STATUS_KEY = {
  unpaid: 'billing.status.unpaid',
  submitted: 'billing.status.submitted',
  paid: 'billing.status.paid',
  cancelled: 'billing.status.cancelled',
} as const

function StatusPill({ status }: { status: StudentInvoice['status'] }) {
  const { t } = useLanguage()
  const map: Record<StudentInvoice['status'], string> = {
    unpaid: 'bg-[#fef3c7] text-[#92600a]',
    submitted: 'bg-[#dbeafe] text-[#1e46a4]',
    paid: 'bg-success-bg text-success',
    cancelled: 'bg-bg-soft text-muted',
  }
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${map[status]}`}>{t(STATUS_KEY[status])}</span>
}

function InvoiceCard({
  inv,
  studentName,
  clientEmail,
  clientPhone,
  bankDetails,
  cardOn,
  onChanged,
}: {
  inv: StudentInvoice
  studentName: string
  clientEmail: string | null
  clientPhone: string | null
  bankDetails: string
  cardOn: boolean
  onChanged: () => void
}) {
  const { t, lang } = useLanguage()
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [ack, setAck] = useState(inv.status === 'submitted')

  const submit = useMutation({
    mutationFn: async () => {
      if (inv.status === 'unpaid') await recordConsent('payment_no_refund', { userId: inv.user_id, ref: `invoice:${inv.id}` })
      await submitReceipt(inv.id, file!)
    },
    onSuccess: () => {
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
      onChanged()
    },
  })

  const payable = inv.status === 'unpaid' || inv.status === 'submitted'
  const [cardBusy, setCardBusy] = useState(false)
  const [cardError, setCardError] = useState('')
  const payByCard = async () => {
    if (!ack) return
    setCardBusy(true)
    setCardError('')
    try {
      await recordConsent('payment_no_refund', { ref: `invoice:${inv.id}` })
      window.location.href = await startCardPayment({ kind: 'invoice', invoiceId: inv.id })
    } catch (e) {
      setCardError(cardPaymentError(e instanceof Error ? e.message : '', lang === 'ar'))
      setCardBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border-2 bg-white p-3.5 shadow-sm">
      <div className="flex items-center justify-end">
        <StatusPill status={inv.status} />
      </div>

      <InvoiceDocument
        id={inv.id}
        title={inv.title}
        description={inv.description}
        amountCents={inv.amount_cents}
        createdAt={inv.created_at}
        studentName={studentName}
        clientEmail={clientEmail}
        clientPhone={clientPhone}
      />

      {inv.status === 'paid' && (
        <div className="rounded-lg bg-success-bg px-3.5 py-2.5 text-[13px] font-semibold text-success">
          {t('billing.paidNote')}
        </div>
      )}

      {inv.status === 'cancelled' && <div className="text-[13px] text-muted">{t('billing.cancelledNote')}</div>}

      {payable && (
        <div className="rounded-lg border border-border-2 bg-bg-soft p-3.5">
          {inv.status === 'submitted' ? (
            <div className="mb-3 rounded-md bg-[#dbeafe] px-3 py-2 text-[12.5px] font-semibold text-[#1e46a4]">
              {t('billing.submittedNote')}
            </div>
          ) : (
            <>
              <div className="mb-1 text-[13px] font-bold text-navy">{t('billing.howToPay')}</div>
              <div className="mb-3 whitespace-pre-wrap text-[12.5px] leading-relaxed text-navy" dir="auto">
                {bankDetails || t('billing.noBankYet')}
              </div>
            </>
          )}

          {inv.status === 'unpaid' && (
            <div className="mb-3">
              <PaymentAck checked={ack} onChange={setAck} />
            </div>
          )}
          {cardOn && inv.status === 'unpaid' && (
            <div className="mb-3.5 border-b border-border-2 pb-3.5">
              <button
                onClick={() => void payByCard()}
                disabled={!ack || cardBusy}
                className="rounded-md bg-navy px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
              >
                {cardBusy ? (lang === 'ar' ? 'جارٍ التحويل لصفحة الدفع...' : 'Redirecting to payment…') : lang === 'ar' ? 'ادفع بالبطاقة' : 'Pay by card'}
              </button>
              <div className="mt-1.5 text-[11.5px] text-muted">
                {lang === 'ar' ? 'مدى، فيزا، ماستركارد، Apple Pay، عبر بوابة بيلينك المرخّصة من البنك المركزي السعودي. أو ادفع بالتحويل البنكي أدناه.' : 'mada, Visa, Mastercard or Apple Pay through Paylink, licensed by the Saudi Central Bank. Or pay by bank transfer below.'}
              </div>
              {cardError && <div className="mt-1.5 text-[12.5px] text-error">{cardError}</div>}
            </div>
          )}
          <div className="text-[12.5px] font-semibold text-navy">{t('billing.uploadReceipt')}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-[12px] text-muted file:me-2 file:rounded-md file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-white"
            />
            <button
              disabled={!file || !ack || submit.isPending}
              onClick={() => submit.mutate()}
              className="rounded-md bg-success px-4 py-1.75 text-[12.5px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {inv.status === 'submitted' ? t('billing.resend') : t('billing.iPaid')}
            </button>
          </div>
          {submit.isError && <div className="mt-1.5 text-[12px] text-error">{t('billing.uploadError')}</div>}
        </div>
      )}
    </div>
  )
}

export function StudentBillingPage() {
  const { t, lang } = useLanguage()
  const { profile, session } = useAuth()
  const qc = useQueryClient()
  const { data: myPhone } = useQuery({
    queryKey: ['my-phone', profile?.id],
    enabled: !!profile,
    queryFn: () => getMyPhone(profile!.id),
    staleTime: Infinity,
  })
  const { data: invoices, isLoading } = useQuery({ queryKey: ['my-invoices'], queryFn: listMyInvoices, refetchInterval: 60_000 })
  const { data: content } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  const bankDetails = content?.['bank.details']?.[lang] ?? content?.['bank.details']?.en ?? ''
  const refresh = () => void qc.invalidateQueries({ queryKey: ['my-invoices'] })

  return (
    <div>
      <div className="mb-1.5 font-heading text-xl font-bold text-navy">{t('billing.title')}</div>
      <div className="mb-5 text-[13.5px] text-muted">{t('billing.subtitle')}</div>

      {isLoading && <LoadingState />}
      {!isLoading && (invoices ?? []).length === 0 && (
        <div className="rounded-xl border border-dashed border-border-2 bg-bg-soft px-4 py-10 text-center text-[13.5px] text-muted">
          {t('billing.empty')}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {(invoices ?? []).map((inv) => (
          <InvoiceCard
            key={inv.id}
            inv={inv}
            studentName={profile?.name ?? ''}
            clientEmail={session?.user.email ?? null}
            clientPhone={myPhone ?? null}
            bankDetails={bankDetails}
            cardOn={cardPaymentsOn(content)}
            onChanged={refresh}
          />
        ))}
      </div>
    </div>
  )
}
