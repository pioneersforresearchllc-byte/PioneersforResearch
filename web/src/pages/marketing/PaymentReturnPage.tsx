import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import { confirmCardPayment, type CardPaymentStatus } from '@/lib/payments'
import { Icon, type IconName } from '@/components/ui/Icon'

/**
 * Where Paylink sends the payer back. It asks our server to check the payment
 * with Paylink (never trusting the redirect itself), retrying for a short while
 * because the bank's answer can arrive a few seconds late.
 */
export function PaymentReturnPage() {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)
  const qc = useQueryClient()
  const [params] = useSearchParams()
  const order = params.get('order') ?? ''
  const cancelledByPayer = params.get('cancelled') === '1'
  const rawBack = params.get('back') ?? '/'
  // Only same-site paths, never an outside address.
  const back = rawBack.startsWith('/') && !rawBack.startsWith('//') ? rawBack : '/'
  const [status, setStatus] = useState<CardPaymentStatus | 'checking'>('checking')

  useEffect(() => {
    if (!order) {
      setStatus('unknown')
      return
    }
    let stop = false
    let tries = 0
    const check = async () => {
      const res = await confirmCardPayment(order)
      if (stop) return
      if (res.status === 'paid') {
        setStatus('paid')
        void qc.invalidateQueries()
        return
      }
      tries += 1
      if (res.status === 'pending' && tries < 8 && !cancelledByPayer) {
        setTimeout(() => void check(), 2500)
        return
      }
      setStatus(cancelledByPayer && res.status === 'pending' ? 'cancelled' : res.status)
    }
    void check()
    return () => {
      stop = true
    }
  }, [order, cancelledByPayer, qc])

  const view: Record<CardPaymentStatus | 'checking', { icon: IconName; tone: string; title: string; text: string }> = {
    checking: {
      icon: 'clock',
      tone: 'text-navy',
      title: tx('جارٍ التحقق من الدفع', 'Checking your payment'),
      text: tx('نتحقق من العملية مع بوابة الدفع، لا تغلق الصفحة.', 'We are confirming the payment with the gateway. Please keep this page open.'),
    },
    paid: {
      icon: 'check',
      tone: 'text-success',
      title: tx('تم الدفع بنجاح', 'Payment successful'),
      text: tx('شكرًا لك. تم تأكيد الدفع وتفعيل طلبك، وستجد الفاتورة في حسابك.', 'Thank you. Your payment is confirmed and your order is active; the invoice is in your account.'),
    },
    pending: {
      icon: 'clock',
      tone: 'text-accent',
      title: tx('لم يكتمل الدفع بعد', 'Payment not completed yet'),
      text: tx(
        'لم يصلنا تأكيد الدفع حتى الآن. إذا خُصم المبلغ من حسابك فسيُفعَّل طلبك تلقائيًا خلال دقائق، وإلا يمكنك المحاولة مرة أخرى.',
        'We have not received confirmation yet. If the amount was charged, your order will activate automatically within minutes; otherwise you can try again.',
      ),
    },
    cancelled: {
      icon: 'x',
      tone: 'text-error',
      title: tx('لم تتم عملية الدفع', 'Payment was not completed'),
      text: tx('أُلغيت العملية ولم يُخصم أي مبلغ. يمكنك المحاولة مرة أخرى أو الدفع بالتحويل البنكي.', 'The payment was cancelled and nothing was charged. You can try again or pay by bank transfer.'),
    },
    review: {
      icon: 'alert',
      tone: 'text-accent',
      title: tx('الدفع قيد المراجعة', 'Payment under review'),
      text: tx(`وصلنا الدفع لكنه يحتاج مراجعة من فريقنا، وسنتواصل معك قريبًا.`, 'We received the payment but it needs a review by our team; we will contact you shortly.'),
    },
    unknown: {
      icon: 'alert',
      tone: 'text-error',
      title: tx('لم نجد عملية الدفع', 'Payment not found'),
      text: tx('تعذّر العثور على هذه العملية. إذا خُصم منك مبلغ فتواصل معنا وأرفق إيصال البنك.', 'We could not find this payment. If you were charged, contact us with your bank receipt.'),
    },
  }
  const v = view[status]

  return (
    <div className="mx-auto max-w-[560px] px-5 py-16 text-center">
      <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-bg-soft ${v.tone}`}>
        <Icon name={v.icon} size={28} />
      </div>
      <h1 className="mb-2 font-heading text-[22px] font-bold text-navy">{v.title}</h1>
      <p className="mb-7 text-[14px] leading-7 text-muted">{v.text}</p>
      {status !== 'checking' && (
        <Link to={back} className="inline-block rounded-md bg-navy px-6 py-3 text-[14px] font-semibold text-white no-underline hover:bg-navy-hover">
          {tx('متابعة', 'Continue')}
        </Link>
      )}
    </div>
  )
}
