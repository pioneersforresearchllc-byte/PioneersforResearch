import { supabase } from '@/lib/supabase'

/**
 * Card payments through Paylink (migration 0096, Edge Functions
 * paylink-checkout and paylink-confirm). The browser only starts a payment and
 * asks for its status; the server prices it and checks it with Paylink.
 */
export type CardPurchase =
  | { kind: 'course'; courseId: string; code?: string }
  | { kind: 'invoice'; invoiceId: string }
  | { kind: 'consultation'; consultationId: string }

export type CardPaymentStatus = 'paid' | 'pending' | 'cancelled' | 'review' | 'unknown'

/** Turns a server error code into a message the payer understands. */
export function cardPaymentError(code: string, ar: boolean): string {
  const tx = (a: string, e: string) => (ar ? a : e)
  if (code.includes('phone_required'))
    return tx('أضف رقم جوالك من صفحة «حسابي» أولًا، فبوابة الدفع تطلبه لإصدار فاتورة الدفع.', 'Add your mobile number on your account page first; the payment gateway needs it to issue the payment invoice.')
  if (code.includes('consent_required'))
    return tx('تعذّر تسجيل موافقتك، فلم تبدأ عملية الدفع. حدّث الصفحة وحدّد مربع الموافقة ثم حاول مجددًا.', 'Your consent could not be recorded, so no payment was started. Refresh the page, tick the consent box and try again.')
  if (code.includes('invalid_code')) return tx('كود الخصم غير صالح.', 'The discount code is not valid.')
  if (code.includes('too_many_attempts'))
    return tx('محاولات كثيرة لإدخال الكود. حاول مجددًا بعد ساعة.', 'Too many code attempts. Please try again in an hour.')
  if (code.includes('amount_too_large'))
    return tx('المبلغ أكبر من الحد المسموح للدفع بالبطاقة، يُرجى الدفع بالتحويل البنكي.', 'This amount is above the card payment limit; please pay by bank transfer.')
  if (code.includes('amount_too_small')) return tx('المبلغ أقل من الحد الأدنى للدفع بالبطاقة (5 ريالات).', 'The amount is below the card minimum (SAR 5).')
  if (code.includes('already enrolled')) return tx('أنت مسجّل في هذه الدورة بالفعل.', 'You are already enrolled in this course.')
  if (code.includes('full')) return tx('اكتمل عدد المقاعد في هذه الدورة.', 'This course is full.')
  if (code.includes('not payable')) return tx('هذه الفاتورة لم تعد بانتظار الدفع.', 'This is no longer awaiting payment.')
  return tx('الدفع بالبطاقة غير متاح حاليًا. يمكنك الدفع بالتحويل البنكي أو المحاولة لاحقًا.', 'Card payment is not available right now. You can pay by bank transfer or try again later.')
}

async function errorCode(error: unknown, data: unknown): Promise<string> {
  const fromData = (data as { error?: string } | null)?.error
  if (fromData) return fromData
  const ctx = (error as { context?: Response } | null)?.context
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = (await ctx.json()) as { error?: string }
      if (body.error) return body.error
    } catch {
      /* not JSON */
    }
  }
  return 'payment_unavailable'
}

/** Creates the Paylink invoice and returns the payment page URL. Throws the error code. */
export async function startCardPayment(purchase: CardPurchase): Promise<string> {
  const { data, error } = await supabase.functions.invoke('paylink-checkout', { body: purchase })
  const url = (data as { url?: string } | null)?.url
  if (error || !url) throw new Error(await errorCode(error, data))
  return url
}

/** Asks the server to check a payment with Paylink and settle it if paid. */
export async function confirmCardPayment(orderId: string): Promise<{ status: CardPaymentStatus; kind?: string }> {
  const { data, error } = await supabase.functions.invoke('paylink-confirm', { body: { order: orderId } })
  if (error || !data) return { status: 'pending' }
  return data as { status: CardPaymentStatus; kind?: string }
}
