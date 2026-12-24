import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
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
import { recordPaymentConsent } from '@/lib/legal'
import { LoadingState } from '@/components/LoadingState'
import { Icon } from '@/components/ui/Icon'
import { invoiceNumber } from '@/lib/identity'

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

type Method = 'mada' | 'bank'

export function InvoiceCard({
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
  const ar = lang === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)
  const locale = ar ? 'ar-SA' : 'en-US'
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [method, setMethod] = useState<Method>(cardOn && inv.status === 'unpaid' ? 'mada' : 'bank')
  const [showInvoice, setShowInvoice] = useState(false)
  const [cardBusy, setCardBusy] = useState(false)
  const [cardError, setCardError] = useState('')
  const [agreed, setAgreed] = useState(false)

  const submit = useMutation({
    mutationFn: async () => {
      if (inv.status === 'unpaid') await recordPaymentConsent(inv.user_id, `invoice:${inv.id}`)
      await submitReceipt(inv.id, file!)
    },
    onSuccess: () => {
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
      onChanged()
    },
  })

  const payByCard = async () => {
    setCardBusy(true)
    setCardError('')
    try {
      await recordPaymentConsent(inv.user_id, `invoice:${inv.id}`)
      window.location.href = await startCardPayment({ kind: 'invoice', invoiceId: inv.id })
    } catch (e) {
      setCardError(cardPaymentError(e instanceof Error ? e.message : '', ar))
      setCardBusy(false)
    }
  }

  const payable = inv.status === 'unpaid' || inv.status === 'submitted'
  const choosing = inv.status === 'unpaid' && cardOn
  const dateText = new Intl.DateTimeFormat(ar ? 'ar-u-ca-gregory' : 'en-GB', { dateStyle: 'medium', timeZone: 'Asia/Riyadh' }).format(
    new Date(inv.created_at),
  )

  return (
    <div className="overflow-hidden rounded-xl border border-border-2 bg-white shadow-sm">
      {/* Summary: what it is and how much */}
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 pb-3 md:px-5">
        <div className="min-w-0">
          <div className="text-[15px] font-bold text-navy">{inv.title}</div>
          <div className="mt-0.5 text-[12px] text-muted">
            <span dir="ltr">{invoiceNumber(inv.id)}</span> · {dateText}
          </div>
        </div>
        <div className="text-end">
          <div className="font-heading text-[22px] font-bold leading-tight text-navy">
            <Price cents={inv.amount_cents} locale={locale} />
          </div>
          <div className="mt-1">
            <StatusPill status={inv.status} />
          </div>
        </div>
      </div>

      <div className="px-4 pb-3 md:px-5">
        <button onClick={() => setShowInvoice((v) => !v)} className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-accent hover:underline">
          <Icon name="receipt" size={14} />
          {showInvoice ? tx('إخفاء تفاصيل الفاتورة', 'Hide invoice details') : tx('عرض الفاتورة الرسمية', 'View the official invoice')}
        </button>
        {showInvoice && (
          <div className="mt-3">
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
          </div>
        )}
      </div>

      {inv.status === 'paid' && (
        <div className="flex items-center gap-2 border-t border-border-2 bg-success-bg px-4 py-3 text-[13px] font-semibold text-success md:px-5">
          <Icon name="checkCircle" size={17} />
          {tx('تم استلام الدفعة. شكرًا لك.', 'Payment received. Thank you.')}
        </div>
      )}

      {inv.status === 'cancelled' && (
        <div className="border-t border-border-2 bg-bg-soft px-4 py-3 text-[13px] text-muted md:px-5">{t('billing.cancelledNote')}</div>
      )}

      {payable && (
        <div className="border-t border-border-2 bg-bg-soft px-4 py-4 md:px-5">
          {inv.status === 'submitted' && (
            <div className="mb-3.5 flex items-start gap-2 rounded-lg bg-[#dbeafe] px-3.5 py-2.5 text-[12.5px] font-semibold leading-6 text-[#1e46a4]">
              <Icon name="clock" size={16} className="mt-1 shrink-0" />
              {t('billing.submittedNote')}
            </div>
          )}

          {/* Step 1: choose how to pay */}
          {choosing && (
            <>
              <div className="mb-2 text-[13px] font-bold text-navy">{tx('اختر طريقة الدفع', 'Choose how to pay')}</div>
              <div className="mb-4 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label={tx('طريقة الدفع', 'Payment method')}>
                <MethodOption
                  selected={method === 'mada'}
                  onSelect={() => setMethod('mada')}
                  title={tx('بطاقة مدى', 'mada card')}
                  hint={tx('فوري ويُؤكَّد تلقائيًا', 'Instant, confirmed automatically')}
                  tag={tx('الأسرع', 'Fastest')}
                  logo={<PaymentMethodBadges />}
                />
                <MethodOption
                  selected={method === 'bank'}
                  onSelect={() => setMethod('bank')}
                  title={tx('تحويل بنكي', 'Bank transfer')}
                  hint={tx('يُؤكَّد بعد مراجعة الإيصال', 'Confirmed after the receipt is reviewed')}
                  logo={
                    <span className="flex h-7 w-9 items-center justify-center rounded-md border border-border-2 bg-white text-navy">
                      <Icon name="landmark" size={16} />
                    </span>
                  }
                />
              </div>
            </>
          )}

          {/* Step 2: explicit consent, before any payment details */}
          {inv.status === 'unpaid' && (
            <div className="mb-4">
              <PaymentAck
                checked={agreed}
                onChange={setAgreed}
                action={method === 'mada' && choosing ? tx('ادفع', 'Pay') : tx('إرسال إيصال التحويل', 'Send the transfer receipt')}
              />
            </div>
          )}

          {/* Step 3: details of the chosen method */}
          {method === 'mada' && choosing ? (
            <div className="mb-4">
              <SecurePaymentNote ar={ar} />
              <div className="mt-1.5 text-[11.5px] text-muted">
                {tx('البطاقات الائتمانية (فيزا وماستركارد) غير مقبولة؛ استخدم بطاقة مدى أو التحويل البنكي.', 'Credit cards (Visa, Mastercard) are not accepted; use a mada card or bank transfer.')}
              </div>
            </div>
          ) : (
            <div className="mb-4">
              {inv.status === 'unpaid' && (
                <div className="mb-3 rounded-lg border border-border-2 bg-white p-3.5">
                  <div className="mb-1 text-[12px] font-semibold text-muted">{tx('حوّل المبلغ إلى الحساب التالي', 'Transfer the amount to this account')}</div>
                  <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-navy" dir="auto">
                    {bankDetails || t('billing.noBankYet')}
                  </div>
                </div>
              )}
              <label className="block text-[12.5px] font-semibold text-navy">
                {t('billing.uploadReceipt')}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="mt-1.5 block w-full text-[12px] font-normal text-muted file:me-2 file:rounded-md file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-white"
                />
              </label>
              {submit.isError && (
                <div className="mt-1.5 text-[12px] text-error">
                  {submit.error.message === 'consent_required' ? cardPaymentError('consent_required', ar) : t('billing.uploadError')}
                </div>
              )}
            </div>
          )}

          {/* Step 4: pay */}
          {method === 'mada' && choosing ? (
            <>
              <button
                onClick={() => void payByCard()}
                disabled={cardBusy || !agreed}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-5 py-3.5 text-[15px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
              >
                {cardBusy ? (
                  tx('جارٍ فتح صفحة الدفع...', 'Opening the payment page…')
                ) : (
                  <>
                    <Icon name="lock" size={16} />
                    {tx('ادفع', 'Pay')} <Price cents={inv.amount_cents} locale={locale} /> {tx('بمدى', 'with mada')}
                  </>
                )}
              </button>
              {cardError && <div className="mt-2 rounded-md bg-error/5 px-3 py-2 text-[12.5px] text-error">{cardError}</div>}
            </>
          ) : (
            <button
              disabled={!file || submit.isPending || (inv.status === 'unpaid' && !agreed)}
              onClick={() => submit.mutate()}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-5 py-3.5 text-[15px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
            >
              <Icon name="receipt" size={16} />
              {inv.status === 'submitted' ? t('billing.resend') : tx('إرسال إيصال التحويل', 'Send the transfer receipt')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** One selectable payment method, styled as a radio card. */
function MethodOption({
  selected,
  onSelect,
  title,
  hint,
  tag,
  logo,
}: {
  selected: boolean
  onSelect: () => void
  title: string
  hint: string
  tag?: string
  logo: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex items-center gap-3 rounded-lg border-2 bg-white p-3 text-start transition-colors ${
        selected ? 'border-navy' : 'border-border-2 hover:border-navy/40'
      }`}
    >
      <span className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? 'border-navy' : 'border-border'}`}>
        {selected && <span className="h-2 w-2 rounded-full bg-navy" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-[13.5px] font-bold text-navy">{title}</span>
          {tag && <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10.5px] font-semibold text-success">{tag}</span>}
        </span>
        <span className="mt-0.5 block text-[11.5px] text-muted">{hint}</span>
      </span>
      <span className="shrink-0">{logo}</span>
    </button>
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

  // ?invoice=<id> comes from the WhatsApp invoice message: bring that invoice
  // into view. RLS returns only the signed-in client's own invoices, so an id
  // that isn't theirs is simply not in the list.
  const [params] = useSearchParams()
  const wanted = params.get('invoice')
  const wantedRef = useRef<HTMLDivElement>(null)
  const wantedFound = !!wanted && (invoices ?? []).some((i) => i.id === wanted)
  useEffect(() => {
    if (wantedFound) wantedRef.current?.scrollIntoView({ block: 'start' })
  }, [wanted, wantedFound])

  return (
    <div>
      <div className="mb-1.5 font-heading text-xl font-bold text-navy">{t('billing.title')}</div>
      <div className="mb-5 text-[13.5px] text-muted">
        {cardPaymentsOn(content)
          ? lang === 'ar'
            ? 'الفواتير التي أصدرتها الإدارة لك. ادفع ببطاقة مدى فورًا، أو بالتحويل البنكي مع رفع الإيصال.'
            : 'Invoices issued to you. Pay instantly with a mada card, or by bank transfer with a receipt.'
          : t('billing.subtitle')}
      </div>

      {isLoading && <LoadingState />}
      {wanted && invoices && !wantedFound && (
        <div role="status" className="mb-3 rounded-lg border border-border-2 bg-bg-soft px-4 py-3 text-[13px] leading-6 text-navy">
          {lang === 'ar'
            ? 'الفاتورة المطلوبة غير موجودة في هذا الحساب. إن كان لديك حساب آخر فسجّل الدخول به، أو تواصل معنا.'
            : 'This invoice is not in this account. If you have another account, sign in with it, or contact us.'}
        </div>
      )}
      {!isLoading && (invoices ?? []).length === 0 && (
        <div className="rounded-xl border border-dashed border-border-2 bg-bg-soft px-4 py-10 text-center text-[13.5px] text-muted">
          {t('billing.empty')}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {(invoices ?? []).map((inv) => (
          <div
            key={inv.id}
            ref={inv.id === wanted ? wantedRef : undefined}
            className={inv.id === wanted ? 'scroll-mt-24 rounded-xl ring-2 ring-gold' : undefined}
          >
            <InvoiceCard
              inv={inv}
              studentName={profile?.name ?? ''}
              clientEmail={session?.user.email ?? null}
              clientPhone={myPhone ?? null}
              bankDetails={bankDetails}
              cardOn={cardPaymentsOn(content)}
              onChanged={refresh}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
