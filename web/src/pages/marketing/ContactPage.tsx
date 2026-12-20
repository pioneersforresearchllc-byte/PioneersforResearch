import { useLanguage } from '@/lib/i18n'
import { useContentText } from '@/lib/content'
import { useStaticPageMeta } from '@/lib/useDocumentMeta'
import { ContactForm } from '@/components/ContactForm'

export function MarketingContactPage() {
  const { t } = useLanguage()
  const ct = useContentText()
  useStaticPageMeta('/contact')

  return (
    <div className="ink-surface overflow-hidden px-4 py-16 text-white md:px-16 md:py-24">

      <div className="relative mx-auto max-w-130">
        <div className="mb-9 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1 text-[13px] font-semibold text-gold-light">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-light" /> {ct('home.contact.eyebrow')}
          </div>
          <h1 className="font-heading text-[32px] font-bold md:text-[48px]">{ct('home.contact.title')}</h1>
        </div>
        <ContactForm />
        <div className="mt-8 text-center text-[13.5px] text-white/70">
          {t('contactPage.orEmail')}{' '}
          <a href="mailto:support@pioneersresearch.com" className="font-semibold text-gold no-underline">
            support@pioneersresearch.com
          </a>
        </div>
      </div>
    </div>
  )
}
