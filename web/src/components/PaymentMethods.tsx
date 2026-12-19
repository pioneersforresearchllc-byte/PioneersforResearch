/**
 * The payment method we accept through Paylink: mada only (lowest fee;
 * paylink-checkout sends supportedCardBrands=["mada"]). Shown so the payer
 * knows before leaving the site which card to use.
 */
export function PaymentMethodBadges({ className = '' }: { className?: string }) {
  const chip = 'flex h-7 items-center justify-center rounded-md border border-border-2 bg-white px-2'
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`} dir="ltr" aria-label="mada">
      <span className={chip} title="mada">
        <span className="flex flex-col items-center leading-none">
          <span className="text-[10px] font-bold text-[#259bd6]">مدى</span>
          <span className="text-[8.5px] font-bold tracking-wide text-[#84b740]">mada</span>
        </span>
      </span>
    </div>
  )
}

/** One line of reassurance under a card-payment button. */
export function SecurePaymentNote({ ar }: { ar: boolean }) {
  return (
    <div className="flex items-start gap-1.5 text-[11.5px] leading-5 text-muted">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0" aria-hidden="true">
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
      <span>
        {ar
          ? 'دفع آمن عبر بوابة «بيلينك» المرخّصة من البنك المركزي السعودي. لا نطّلع على بيانات بطاقتك ولا نحفظها، ويُؤكَّد الدفع تلقائيًا فور إتمامه.'
          : 'Secure payment through Paylink, licensed by the Saudi Central Bank. We never see or store your card details, and the payment is confirmed automatically.'}
      </span>
    </div>
  )
}
