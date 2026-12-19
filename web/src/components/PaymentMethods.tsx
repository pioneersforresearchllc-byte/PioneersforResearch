/**
 * The card brands Paylink accepts on our plan (mada, Visa, Mastercard,
 * Apple Pay), drawn as small neutral badges so the payer knows before
 * leaving the site which methods will be offered.
 */
export function PaymentMethodBadges({ className = '' }: { className?: string }) {
  const base = 'flex h-7 items-center justify-center rounded-md border px-2'
  const chip = `${base} border-border-2 bg-white`
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`} dir="ltr" aria-label="mada, Visa, Mastercard, Apple Pay">
      <span className={chip} title="mada">
        <span className="flex flex-col items-center leading-none">
          <span className="text-[10px] font-bold text-[#259bd6]">مدى</span>
          <span className="text-[8.5px] font-bold tracking-wide text-[#84b740]">mada</span>
        </span>
      </span>
      <span className={chip} title="Visa">
        <span className="text-[13px] font-black italic tracking-tight text-[#1a1f71]">VISA</span>
      </span>
      <span className={chip} title="Mastercard">
        <svg width="30" height="18" viewBox="0 0 30 18" aria-hidden="true">
          <circle cx="11" cy="9" r="7" fill="#eb001b" />
          <circle cx="19" cy="9" r="7" fill="#f79e1b" />
          <path d="M15 3.3a7 7 0 0 1 0 11.4 7 7 0 0 1 0-11.4z" fill="#ff5f00" />
        </svg>
      </span>
      <span className={`${base} gap-0.5 border-black bg-black`} title="Apple Pay">
        <svg width="12" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="#fff">
          <path d="M16.37 12.67c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.89-1.74.03-3.35 1.01-4.25 2.57-1.81 3.14-.46 7.79 1.3 10.34.86 1.25 1.89 2.65 3.24 2.6 1.3-.05 1.79-.84 3.36-.84 1.57 0 2.01.84 3.38.81 1.4-.02 2.29-1.27 3.14-2.53.99-1.45 1.4-2.86 1.42-2.93-.03-.01-2.72-1.04-2.73-4.12zM13.8 5.04c.72-.87 1.2-2.07 1.07-3.27-1.03.04-2.28.69-3.02 1.56-.66.77-1.24 2-1.09 3.18 1.15.09 2.32-.58 3.04-1.47z" />
        </svg>
        <span className="text-[12px] font-semibold text-white">Pay</span>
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
