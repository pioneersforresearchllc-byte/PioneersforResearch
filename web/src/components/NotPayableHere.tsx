import { useLanguage } from '@/lib/i18n'
import { Icon } from '@/components/ui/Icon'

const TEXT = {
  course: {
    ar: 'الاشتراك في هذه الدورة غير متاح من داخل التطبيق. إذا كنت مسجّلًا فيها بالفعل فستجدها في لوحتك.',
    en: 'Enrolling in this course is not available in the app. If you are already enrolled, you will find it in your dashboard.',
  },
  invoice: {
    ar: 'هذه الفاتورة بانتظار السداد، والسداد غير متاح من داخل التطبيق.',
    en: 'This invoice is awaiting payment. Payment is not available in the app.',
  },
  review: {
    ar: 'استلمنا إيصال الدفع، وهو قيد المراجعة.',
    en: 'We received your payment receipt and it is under review.',
  },
}

/**
 * Stands in for every checkout inside the Android / iOS apps. The wording must
 * stay neutral: Apple does not allow it to say or link to where people can pay.
 */
export function NotPayableHere({ what }: { what: keyof typeof TEXT }) {
  const { lang } = useLanguage()
  return (
    <div className="flex items-start gap-2 rounded-md bg-bg-soft px-3.5 py-3 text-[13.5px] leading-6 text-muted-2">
      <Icon name={what === 'review' ? 'clock' : 'receipt'} size={17} className="mt-1 shrink-0 text-accent" />
      <span>{TEXT[what][lang === 'ar' ? 'ar' : 'en']}</span>
    </div>
  )
}
