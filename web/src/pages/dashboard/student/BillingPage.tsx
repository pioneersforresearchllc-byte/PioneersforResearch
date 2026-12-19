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
import { PaymentMethodBadges, SecurePaymentNote } from '@/components/PaymentMethods'
import { Price } from '@/components/Riyal'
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
  const ar = lang === 'ar'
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
          {inv.status === 'submitted' && (
            <div className="mb-3 rounded-md bg-[#dbeafe] px-3 py-2 text-[12.5px] font-semibold text-[#1e46a4]">
              {t('billing.submittedNote')}
            </div>
          )}

          {inv.status === 'unpaid' && (
            <div className="mb-3.5">
              <PaymentAck checked={ack} onChange={setAck} />
            </div>
          )}

          {/* Option 1: online card payment (instant, confirmed automatically) */}
          {cardOn && inv.status === 'unpaid' && (
            <>
              <div className="rounded-lg border-2 border-navy/80 bg-white p-4">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[14px] font-bold text-navy">{ar ? 'الدفع الإلكتروني' : 'Pay online'}</div>
                  <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                    {ar ? 'فوري وتأكيد تلقائي' : 'Instant, confirmed automatically'}
                  </span>
                </div>
                <div className="mb-3 text-[12.5px] text-muted">
                  {ar ? 'ادفع ببطاقة مدى. الدفع بالبطاقات الائتمانية (فيزا وماستركارد) غير متاح، ويمكنك التحويل البنكي بدلًا منه.' : 'Pay with a mada card. Credit cards (Visa and Mastercard) are not accepted; you can pay by bank transfer instead.'}
                </div>
                <PaymentMethodBadges className="mb-3.5" />
                <button
                  onClick={() => void payByCard()}
                  disabled={!ack || cardBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-navy px-5 py-3 text-[14.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50 sm:w-auto sm:min-w-[260px]"
                >
                  {cardBusy ? (
                    ar ? 'جارٍ فتح صفحة الدفع...' : 'Opening the payment page…'
                  ) : (
                    <>
                      {ar ? 'ادفع الآن' : 'Pay now'}
                      <span className="font-normal opacity-80">·</span>
                      <Price cents={inv.amount_cents} locale={ar ? 'ar-SA' : 'en-US'} />
                    </>
                  )}
                </button>
                {!ack && <div className="mt-1.5 text-[11.5px] text-accent">{ar ? 'وافق على سياسة الاسترجاع أعلاه لتفعيل الدفع.' : 'Accept the refund policy above to continue.'}</div>}
                {cardError && <div className="mt-2 rounded-md bg-error/5 px-3 py-2 text-[12.5px] text-error">{cardError}</div>}
                <div className="mt-3">
                  <SecurePaymentNote ar={ar} />
                </div>
              </div>

              <div className="my-3.5 flex items-center gap-3 text-[12px] text-muted">
                <span className="h-px flex-1 bg-border-2" />
                {ar ? 'أو' : 'or'}
                <span className="h-px flex-1 bg-border-2" />
              </div>
            </>
          )}

          {/* Option 2: bank transfer + receipt (reviewed by the admin) */}
          <div className={cardOn && inv.status === 'unpaid' ? 'rounded-lg border border-border-2 bg-white p-4' : ''}>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[13.5px] font-bold text-navy">{cardOn ? (ar ? 'التحويل البنكي' : 'Bank transfer') : t('billing.howToPay')}</div>
              {cardOn && (
                <span className="rounded-full bg-bg-soft px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                  {ar ? 'يُؤكَّد بعد مراجعة الإيصال' : 'Confirmed after the receipt is reviewed'}
                </span>
              )}
            </div>
            {inv.status === 'unpaid' && (
              <div className="mb-3 whitespace-pre-wrap text-[12.5px] leading-relaxed text-navy" dir="auto">
                {bankDetails || t('billing.noBankYet')}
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
                className="rounded-md border border-navy px-4 py-1.75 text-[12.5px] font-semibold text-navy hover:bg-navy hover:text-white disabled:opacity-50"
              >
                {inv.status === 'submitted' ? t('billing.resend') : t('billing.iPaid')}
              </button>
            </div>
            {submit.isError && <div className="mt-1.5 text-[12px] text-error">{t('billing.uploadError')}</div>}
          </div>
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
