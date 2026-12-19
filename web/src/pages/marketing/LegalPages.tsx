import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import { fetchSiteContent, resolveWhatsapp } from '@/lib/content'
import { EMAIL, PRIVACY, REFUND, TERMS, type Doc, type Lang } from '@/lib/legalDocs'
import { legalDocsHash, TERMS_VERSION } from '@/lib/legal'
import { CONSULTANT_AGREEMENT, CONSULTANT_AGREEMENT_VERSION, consultantAgreementHash } from '@/lib/consultantAgreement'
import { CPD_POLICY, CPD_POLICY_VERSION } from '@/lib/cpdPolicy'

/** The version is the publication date (YYYY-MM-DD), so the shown date can never drift from it. */
const effective = (version: string) => {
  const date = (locale: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${version}T00:00:00Z`))
  return {
    ar: `تاريخ السريان وآخر تحديث: ${date('ar-u-ca-gregory-nu-latn')} — الإصدار ${version}`,
    en: `Effective & last updated: ${date('en-GB')} — version ${version}`,
  }
}
const EFFECTIVE = effective(TERMS_VERSION)

/** Full legal document page. Defaults to the Terms/Privacy/Refund set; the
 *  Consultant Agreement passes its own version and fingerprint. */
export function LegalDoc({
  doc,
  lang,
  version = EFFECTIVE,
  hashKey = ['legal-docs-hash', TERMS_VERSION],
  hashFn = legalDocsHash,
  embedded = false,
}: {
  doc: Doc
  lang: Lang
  version?: Record<Lang, string>
  hashKey?: string[]
  hashFn?: () => Promise<string>
  embedded?: boolean
}) {
  const { data: content } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  const wa = resolveWhatsapp(content)
  const { data: hash } = useQuery({ queryKey: hashKey, queryFn: hashFn, staleTime: Infinity })
  return (
    <div className={embedded ? '' : 'mx-auto max-w-3xl px-4 py-10 md:px-8 md:py-16'}>
      {!embedded && (
        <Link to="/" className="mb-4 inline-block text-[13px] text-muted no-underline">
          {lang === 'ar' ? '→ الرئيسية' : '← Home'}
        </Link>
      )}
      <h1 className="font-heading mb-2 text-[26px] font-bold text-navy md:text-[32px]">{doc.title}</h1>
      <div className="mb-6 text-[12.5px] text-faint">{version[lang]}</div>
      <p className="mb-4 text-[15px] leading-8 text-muted-2">{doc.intro}</p>
      <div className="mb-8 rounded-xl border border-border bg-bg-soft px-4 py-3 text-[13.5px] leading-7 text-navy">
        {lang === 'ar' ? 'للتواصل: ' : 'Contact: '}
        <a href={`mailto:${EMAIL}`} className="font-semibold text-navy">
          {EMAIL}
        </a>
        {wa && (
          <>
            {' — '}
            {lang === 'ar' ? 'واتساب: ' : 'WhatsApp: '}
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" dir="ltr" className="font-semibold text-navy">
              +{wa}
            </a>
          </>
        )}
        <div className="mt-1 flex flex-wrap gap-x-4 text-[12.5px]">
          <Link to="/terms" className="text-muted">{lang === 'ar' ? 'الشروط والأحكام' : 'Terms'}</Link>
          <Link to="/privacy" className="text-muted">{lang === 'ar' ? 'سياسة الخصوصية' : 'Privacy'}</Link>
          <Link to="/refund" className="text-muted">{lang === 'ar' ? 'سياسة الإلغاء وعدم الاسترداد' : 'Cancellation & no refunds'}</Link>
          <Link to="/consultant-agreement" className="text-muted">{lang === 'ar' ? 'اتفاقية المدرّب' : 'Trainer agreement'}</Link>
          <Link to="/disclosure-policy" className="text-muted">{lang === 'ar' ? 'سياسة الإفصاح وتضارب المصالح' : 'Disclosure & COI policy'}</Link>
        </div>
      </div>
      <div className="flex flex-col gap-6">
        {doc.sections.map((s, i) => (
          <section key={i}>
            <h2 className="font-heading mb-2 text-[17px] font-bold text-navy">
              {i + 1}. {s.h}
            </h2>
            {s.p.map((para, j) => (
              <p key={j} className="mb-2 text-[14px] leading-7 text-muted-2">
                {para}
              </p>
            ))}
          </section>
        ))}
      </div>
      {hash && (
        <div className="mt-10 border-t border-border pt-4 text-[11px] leading-5 text-faint" dir="ltr">
          {lang === 'ar' ? 'بصمة نص هذا الإصدار (SHA-256)' : 'Fingerprint of this version (SHA-256)'}: <span className="break-all font-mono">{hash}</span>
        </div>
      )}
    </div>
  )
}

export function TermsPage() {
  const { lang } = useLanguage()
  return <LegalDoc doc={TERMS[lang]} lang={lang} />
}

export function PrivacyPage() {
  const { lang } = useLanguage()
  return <LegalDoc doc={PRIVACY[lang]} lang={lang} />
}

export function RefundPage() {
  const { lang } = useLanguage()
  return <LegalDoc doc={REFUND[lang]} lang={lang} />
}

async function cpdPolicyHash(): Promise<string> {
  const text = JSON.stringify({ version: CPD_POLICY_VERSION, policy: CPD_POLICY })
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

export function CpdPolicyPage() {
  const { lang } = useLanguage()
  return (
    <LegalDoc
      doc={CPD_POLICY[lang]}
      lang={lang}
      version={{
        ar: `تاريخ السريان: 29 أكتوبر 2026 — آخر تحديث: 8 نوفمبر 2026 — الإصدار ${CPD_POLICY_VERSION}`,
        en: `Effective 29 October 2026 — last updated 8 November 2026 — version ${CPD_POLICY_VERSION}`,
      }}
      hashKey={['cpd-policy-hash', CPD_POLICY_VERSION]}
      hashFn={cpdPolicyHash}
    />
  )
}

export function ConsultantAgreementPage() {
  const { lang } = useLanguage()
  return (
    <LegalDoc
      doc={CONSULTANT_AGREEMENT[lang]}
      lang={lang}
      version={effective(CONSULTANT_AGREEMENT_VERSION)}
      hashKey={['consultant-agreement-hash', CONSULTANT_AGREEMENT_VERSION]}
      hashFn={consultantAgreementHash}
    />
  )
}
