import { useStaticPageMeta } from '@/lib/useDocumentMeta'
import { ServicesSection } from '@/pages/marketing/MarketingHome'

export function MarketingServicesPage() {
  useStaticPageMeta('/services')

  return (
    <div>
      <ServicesSection asPage />
    </div>
  )
}
