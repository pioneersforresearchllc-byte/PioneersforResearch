import { useLanguage } from '@/lib/i18n'
import { Icon } from '@/components/ui/Icon'
import { invoiceWhatsappUrl, type WhatsappInvoice } from '@/lib/invoiceWhatsapp'

/**
 * Owner: opens WhatsApp on the client's chat with a ready invoice message.
 * Nothing is sent until the owner presses send there.
 */
export function InvoiceWhatsappButton({
  inv,
  clientName,
  phone,
}: {
  inv: WhatsappInvoice
  clientName: string | null | undefined
  /** wa.me digits; null when the client has no saved number. */
  phone: string | null
}) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  if (inv.status === 'cancelled') return null
  const label =
    inv.status === 'paid'
      ? ar ? 'تأكيد السداد عبر واتساب' : 'Confirm payment on WhatsApp'
      : ar ? 'إرسال عبر واتساب' : 'Send on WhatsApp'
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <a
        href={invoiceWhatsappUrl(inv, clientName, phone, ar)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-md bg-[#157f3f] px-2.5 py-1 text-[11.5px] font-semibold text-white no-underline hover:opacity-90"
      >
        <Icon name="message" size={13} />
        {label}
      </a>
      {!phone && (
        <span className="text-[11px] text-muted">
          {ar ? 'لا يوجد رقم محفوظ، اختر المحادثة في واتساب' : 'No saved number; pick the chat in WhatsApp'}
        </span>
      )}
    </span>
  )
}
