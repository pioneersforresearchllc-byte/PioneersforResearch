// Site-wide identity used by search engines and AI answer engines: one source
// for the canonical origin, the brand's names, and the Organization / WebSite
// structured data. The build-time prerender (src/seo/prerender.ts) writes it
// into every page; index.html keeps a static copy for `vite dev`.

export const SITE_URL = 'https://pioneersresearch.com'
export const ORG_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`

export const BRAND_AR = 'الرواد الاستشارية للتدريب والأبحاث'
export const BRAND_EN = 'Pioneers Consulting for Training and Research'
export const LEGAL_NAME = 'Pioneers Health Research Consulting'
export const SUPPORT_EMAIL = 'support@pioneersresearch.com'
export const LOGO_URL = `${SITE_URL}/pwa-512.png`
export const OG_IMAGE = `${SITE_URL}/og-image.png?v=2`

/** Every name people (and models) use for the company, so a search for any of
 *  them resolves to this one entity. */
export const ALTERNATE_NAMES = [
  BRAND_AR,
  'الرواد الاستشارية للبحوث الصحية',
  'الرواد الاستشارية للأبحاث الصحية',
  'الرواد الاستشارية للأبحاث',
  'الرواد للأبحاث الصحية',
  'شركة الرواد الاستشارية للبحوث الصحية',
  'بايونيرز للأبحاث الصحية',
  'بيونيرز للأبحاث الصحية',
  'بايونيرز هيلث ريسيرتش',
  'Pioneers Research',
  'Pioneers Health Research',
  LEGAL_NAME,
]

/** Official registration details, as published on /about and /institutions. */
export const REGISTRATION = {
  misaLicense: '24926274626',
  unifiedNumber: '7055175363',
  taxNumber: '3150160068',
  nationalAddress: 'JHJA8230',
}

export const KNOWS_ABOUT = [
  'Scientific research methodology',
  'Health and clinical research',
  'Research proposal writing',
  'Biostatistics and statistical data analysis (SPSS, R)',
  'Systematic reviews and meta-analysis',
  'Research ethics and IRB submissions',
  'Good Clinical Practice (GCP)',
  'Academic and scientific writing',
  'Publishing in peer-reviewed and Scopus-indexed journals',
  'Thesis and dissertation mentorship',
  'Continuing Professional Development (CPD)',
  'منهجية البحث العلمي',
  'التحليل الإحصائي',
  'كتابة خطة البحث',
  'النشر العلمي في المجلات المحكمة',
  'التعليم الطبي المستمر',
]

export const ORG_DESCRIPTION_AR =
  'الرواد الاستشارية للتدريب والأبحاث (Pioneers Consulting for Training and Research) شركة سعودية مرخّصة من وزارة الاستثمار ومقرها جدة، تقدّم التدريب والإشراف والاستشارات في البحث العلمي والصحي: من صياغة السؤال البحثي وكتابة خطة البحث والمنهجية، إلى التحليل الإحصائي (SPSS وR) والكتابة العلمية والنشر في المجلات المحكمة، للأفراد والمؤسسات.'
export const ORG_DESCRIPTION_EN =
  'Pioneers Consulting for Training and Research is a licensed Saudi company based in Jeddah that provides training, mentorship and consulting in scientific and health research — from framing the research question, proposal writing and methodology to statistical analysis (SPSS, R), scientific writing and publishing in peer-reviewed journals — for individuals and institutions.'

export interface OrgExtras {
  /** Bare international digits (e.g. 9665XXXXXXXX), or '' when not set. */
  whatsapp?: string
  sameAs?: string[]
  slogan?: string
  /** Public services, for the organization's offer catalog. */
  services?: { name: string; url: string; description?: string }[]
  /** Active public team members. */
  team?: { name: string; jobTitle?: string }[]
}

/** The Organization node (schema.org), referenced by @id from every page. */
export function organizationNode(x: OrgExtras = {}): Record<string, unknown> {
  const phone = x.whatsapp ? `+${x.whatsapp}` : undefined
  return {
    '@type': ['EducationalOrganization', 'ProfessionalService'],
    '@id': ORG_ID,
    name: BRAND_EN,
    legalName: LEGAL_NAME,
    alternateName: ALTERNATE_NAMES,
    url: `${SITE_URL}/`,
    logo: { '@type': 'ImageObject', '@id': `${SITE_URL}/#logo`, url: LOGO_URL, width: 512, height: 512, caption: BRAND_EN },
    image: OG_IMAGE,
    description: ORG_DESCRIPTION_AR,
    disambiguatingDescription:
      'A licensed Saudi research training, mentorship and consulting company (Jeddah) — not affiliated with any other organization named "Pioneer".',
    ...(x.slogan ? { slogan: x.slogan } : {}),
    email: SUPPORT_EMAIL,
    ...(phone ? { telephone: phone } : {}),
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: SUPPORT_EMAIL,
        ...(phone ? { telephone: phone } : {}),
        availableLanguage: ['Arabic', 'English'],
        areaServed: 'SA',
      },
    ],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Jeddah',
      addressRegion: 'Makkah Province',
      addressCountry: 'SA',
    },
    areaServed: [
      { '@type': 'Country', name: 'Saudi Arabia' },
      { '@type': 'Place', name: 'Gulf Cooperation Council (GCC)' },
      { '@type': 'Place', name: 'Arab world' },
    ],
    identifier: [
      { '@type': 'PropertyValue', propertyID: 'MISA license', name: 'Ministry of Investment (MISA) license', value: REGISTRATION.misaLicense },
      { '@type': 'PropertyValue', propertyID: 'Unified Establishment Number', name: 'Unified Establishment Number', value: REGISTRATION.unifiedNumber },
    ],
    taxID: REGISTRATION.taxNumber,
    knowsAbout: KNOWS_ABOUT,
    knowsLanguage: ['ar', 'en'],
    ethicsPolicy: `${SITE_URL}/disclosure-policy`,
    ...(x.services?.length
      ? {
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'خدمات البحث العلمي | Research services',
            itemListElement: x.services.map((s) => ({
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: s.name, url: s.url, ...(s.description ? { description: s.description } : {}) },
            })),
          },
        }
      : {}),
    ...(x.team?.length
      ? { member: x.team.map((m) => ({ '@type': 'Person', name: m.name, ...(m.jobTitle ? { jobTitle: m.jobTitle } : {}) })) }
      : {}),
    ...(x.sameAs?.length ? { sameAs: x.sameAs } : {}),
  }
}

export function websiteNode(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: BRAND_AR,
    alternateName: [BRAND_EN, 'Pioneers Health Research', 'الرواد الاستشارية للبحوث الصحية', 'بايونيرز للأبحاث الصحية'],
    description: ORG_DESCRIPTION_AR,
    inLanguage: ['ar', 'en'],
    publisher: { '@id': ORG_ID },
  }
}
