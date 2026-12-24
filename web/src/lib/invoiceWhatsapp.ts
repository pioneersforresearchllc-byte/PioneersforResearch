import type { InvoiceStatus } from '@/lib/billing'
import { invoiceNumber } from '@/lib/identity'

// The client may open the message anywhere, so the link is always the live site.
const SITE_URL = 'https://pioneersresearch.com'

export interface WhatsappInvoice {
  id: string
  title: string
  amount_cents: number
  status: InvoiceStatus
}

/** Phone as typed on a request → wa.me digits (05xxxxxxxx → 9665xxxxxxxx). */
export function waNumber(phone: string | null | undefined): string | null {
  const d = (phone ?? '').replace(/\D/g, '').replace(/^00/, '')
  if (!d) return null
  if (d.startsWith('966')) return d
  if (d.startsWith('05')) return `966${d.slice(1)}`
  if (d.startsWith('5') && d.length === 9) return `966${d}`
  return d
}

/**
 * Opens this one invoice on the client's billing page. The page needs the
 * billed client's own sign-in and RLS returns only their rows, so a forwarded
 * link shows nobody else's invoice.
 */
export function invoiceLink(id: string): string {
  return `${SITE_URL}/student/billing?invoice=${id}`
}

/** The ready message; its wording follows the invoice status. */
export function invoiceMessage(inv: WhatsappInvoice, name: string | null | undefined, ar: boolean): string {
  const amount = (inv.amount_cents / 100).toLocaleString('en-US', { minimumFractionDigits: inv.amount_cents % 100 ? 2 : 0, maximumFractionDigits: 2 })
  const who = (name ?? '').trim()
  const intro = {
    unpaid: ar ? 'صدرت فاتورتك، وهذه تفاصيلها:' : 'Your invoice is ready. Here are the details:',
    submitted: ar ? 'وصلنا إيصال التحويل للفاتورة التالية، وهو قيد المراجعة:' : 'We received your transfer receipt for this invoice and are reviewing it:',
    paid: ar ? 'تم استلام دفعتك، شكرًا لك. تفاصيل الفاتورة:' : 'We received your payment, thank you. Invoice details:',
    cancelled: ar ? 'أُلغيت الفاتورة التالية:' : 'This invoice was cancelled:',
  }[inv.status]
  const linkLabel =
    inv.status === 'unpaid'
      ? ar ? 'للاطلاع على الفاتورة والدفع، سجّل الدخول بحسابك من الرابط:' : 'To view the invoice and pay, sign in to your account here:'
      : ar ? 'للاطلاع على الفاتورة، سجّل الدخول بحسابك من الرابط:' : 'To view the invoice, sign in to your account here:'
  return [
    ar ? `مرحبًا${who ? ` ${who}` : ''}،` : `Hello${who ? ` ${who}` : ''},`,
    '',
    intro,
    ar ? `رقم الفاتورة: *${invoiceNumber(inv.id)}*` : `Invoice number: *${invoiceNumber(inv.id)}*`,
    ar ? `البيان: ${inv.title}` : `For: ${inv.title}`,
    ar ? `المبلغ: *${amount} ريال*` : `Amount: *SAR ${amount}*`,
    '',
    linkLabel,
    invoiceLink(inv.id),
    '',
    ar ? 'الرواد الاستشارية للتدريب والأبحاث' : 'Pioneers Consulting for Training and Research',
  ].join('\n')
}

/** Without a saved number WhatsApp itself asks which chat to use. */
export function invoiceWhatsappUrl(inv: WhatsappInvoice, name: string | null | undefined, phone: string | null, ar: boolean): string {
  return `https://wa.me/${phone ?? ''}?text=${encodeURIComponent(invoiceMessage(inv, name, ar))}`
}
