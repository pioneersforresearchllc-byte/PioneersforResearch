import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import { fetchSiteContent, resolveWhatsapp, useContentText } from '@/lib/content'
import { listPublicTestimonials } from '@/lib/testimonials'
import { listTeamMembers } from '@/lib/team'
import { Reveal } from '@/components/Reveal'
import { CountUp } from '@/components/ui/motion'
import { FAQ, faqJsonLd } from '@/lib/homeContent'
import { useJsonLd } from '@/lib/useDocumentMeta'

type L = 'ar' | 'en'
const pick = <T,>(lang: L, ar: T, en: T) => (lang === 'ar' ? ar : en)

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto mb-11 max-w-2xl text-center">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-gold/12 px-3.5 py-1 text-[13px] font-semibold text-accent">
        <span className="h-1.5 w-1.5 rounded-full bg-gold" /> {eyebrow}
      </div>
      <h2 className="font-heading text-[28px] font-bold leading-tight text-navy md:text-[42px]">{title}</h2>
      {sub && <p className="mt-3 text-[15.5px] leading-8 text-muted">{sub}</p>}
    </div>
  )
}

const Icon = ({ d, size = 26 }: { d: ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
)

// ── 0. Hero visual + trust line ──────────────────────────────────────────
/** Compact credentials under the hero buttons. */
export function HeroTrustLine({ dark }: { dark?: boolean } = {}) {
  const { lang } = useLanguage()
  const items = lang === 'ar'
    ? ['شركة سعودية مرخّصة', 'سرية تامة لبياناتك', 'شهادات قابلة للتحقق']
    : ['Licensed Saudi company', 'Fully confidential', 'Verifiable certificates']
  return (
    <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
      {items.map((t) => (
        <span key={t} className={`flex items-center gap-1.5 text-[13.5px] font-semibold ${dark ? 'text-white/75' : 'text-navy/75'}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c9a24b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          {t}
        </span>
      ))}
    </div>
  )
}

// ── 1. Trust badges ──────────────────────────────────────────────────────
export function TrustBadges() {
  const { lang } = useLanguage()
  const items = [
    { icon: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>, ar: 'سرية تامة لبياناتك وبحثك', en: 'Full confidentiality' },
    { icon: <><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></>, ar: 'تعديلات ضمن نطاق طلبك', en: 'Revisions within scope' },
    { icon: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>, ar: 'مختصون في البحث الصحي', en: 'Health-research specialists' },
    { icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></>, ar: 'خطة زمنية متفق عليها', en: 'Agreed timeline' },
  ]
  return (
    <div className="ink-flip border-y border-white/10 bg-ink-2 px-4 py-6 md:px-16">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((it, i) => (
          <Reveal key={i} className="flex items-center gap-3 rounded-xl px-2 py-1.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold-light">
              <Icon d={it.icon} size={22} />
            </span>
            <span className="text-[13.5px] font-semibold leading-6 text-white/90 md:text-[14.5px]">{pick(lang, it.ar, it.en)}</span>
          </Reveal>
        ))}
      </div>
    </div>
  )
}

// ── 3. Achievement numbers (owner-entered in the content editor; hidden until set) ──
export function ProofNumbers() {
  const { lang } = useLanguage()
  const { data: content } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  // Numbers aren't language-specific: use whichever language field the owner filled.
  const ct = (key: string) => (content?.[key]?.[lang] || content?.[key]?.ar || content?.[key]?.en || '').trim()
  const stats = [
    { value: ct('home.proof.students'), label: pick(lang, 'طالب وباحث استفاد', 'students & researchers served') },
    { value: ct('home.proof.projects'), label: pick(lang, 'بحث ومشروع منجز', 'projects completed') },
    { value: ct('home.proof.specialties'), label: pick(lang, 'تخصص صحي', 'health specialties') },
    { value: ct('home.proof.satisfaction'), label: pick(lang, 'نسبة رضا العملاء', 'customer satisfaction') },
  ].filter((s) => s.value.trim())
  if (stats.length === 0) return null
  return (
    <div className="ink-surface overflow-hidden border-b border-white/10 px-4 py-12 text-white md:px-16 md:py-16">
      <div className={`relative mx-auto grid max-w-5xl gap-8 text-center ${stats.length >= 4 ? 'grid-cols-2 md:grid-cols-4' : (['grid-cols-1', 'grid-cols-1', 'grid-cols-2', 'grid-cols-3'][stats.length])}`}>
        {stats.map((s, i) => {
          const m = s.value.match(/^([^\d]*)(\d+)(.*)$/)
          return (
            <Reveal key={i}>
              <div className="font-heading text-[38px] font-bold text-gold-light md:text-[54px]">
                {m ? (
                  <>
                    {m[1]}
                    <CountUp to={Number(m[2])} />
                    {m[3]}
                  </>
                ) : (
                  s.value
                )}
              </div>
              <div className="mt-1 text-[14px] text-white/75">{s.label}</div>
            </Reveal>
          )
        })}
      </div>
    </div>
  )
}

// ── 4. Testimonials (approved only) ──────────────────────────────────────
export function Stars({ n, size = 16 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5 text-gold" aria-label={`${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= n ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
        </svg>
      ))}
    </span>
  )
}

export function TestimonialsSection() {
  const { lang } = useLanguage()
  const { data } = useQuery({ queryKey: ['testimonials-public'], queryFn: listPublicTestimonials })
  if (!data || data.length === 0) return null
  const avg = data.reduce((a, t) => a + t.stars, 0) / data.length
  return (
    <div id="reviews" className="px-4 py-12 md:px-16 md:py-20">
      <SectionHead
        eyebrow={pick(lang, 'آراء عملائنا', 'REVIEWS')}
        title={pick(lang, 'ماذا يقول طلابنا', 'What our students say')}
        sub={pick(lang, `متوسط التقييم ${avg.toFixed(1)} من 5 — من ${data.length} تقييم`, `Average ${avg.toFixed(1)} / 5 from ${data.length} reviews`)}
      />
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {data.slice(0, 9).map((t) => (
          <Reveal key={t.id} className="flex flex-col rounded-[24px] border border-border bg-white p-7 shadow-[0_18px_40px_-28px_rgba(11,31,58,0.4)]">
            <Stars n={t.stars} />
            <p className="my-4 flex-1 text-[14.5px] leading-8 text-navy/85">“{t.body}”</p>
            <div className="flex items-center gap-3 border-t border-border pt-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy text-[15px] font-bold text-gold">{t.name.trim().charAt(0)}</span>
              <span className="flex flex-col">
                <span className="text-[14px] font-semibold text-navy">{t.name}</span>
                {t.subtitle && <span className="text-[12.5px] text-muted">{t.subtitle}</span>}
              </span>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  )
}

// ── 5. Expert team (real members only — hidden when none are added) ───────
export function ExpertTeam() {
  const { lang } = useLanguage()
  const ct = useContentText()
  const { data } = useQuery({ queryKey: ['team-members'], queryFn: listTeamMembers })
  if (!data || data.length === 0) return null
  return (
    <div id="team" className="bg-bg-soft px-4 py-12 md:px-16 md:py-20">
      <SectionHead eyebrow={pick(lang, 'فريق الخبراء', 'OUR EXPERTS')} title={ct('home.about.teamTitle')} />
      <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-5">
        {data.map((m) => {
          const title = (lang === 'ar' ? m.title_ar : m.title_en) || m.title_ar || ''
          const bio = (lang === 'ar' ? m.bio_ar : m.bio_en) || ''
          return (
            <Reveal key={m.id} className="group w-full max-w-[300px] overflow-hidden rounded-[24px] border border-border bg-white text-center transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_40px_-20px_rgba(11,31,58,0.45)]">
              <div className="relative h-56 overflow-hidden bg-gradient-to-br from-navy to-[#1f4a7a]">
                {m.photo_url ? (
                  <img src={m.photo_url} alt={m.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                ) : (
                  <span className="flex h-full items-center justify-center font-heading text-[64px] font-bold text-gold/90">{m.name.trim().charAt(0)}</span>
                )}
              </div>
              <div className="p-5">
                <div className="text-[16px] font-bold text-navy">{m.name}</div>
                {title && <div className="mt-1 text-[13px] font-semibold text-accent">{title}</div>}
                {bio && <p className="mt-2.5 text-[13px] leading-6 text-muted">{bio}</p>}
              </div>
            </Reveal>
          )
        })}
      </div>
    </div>
  )
}

// ── 6. Free consultation call-to-action ──────────────────────────────────
export function ConsultCta() {
  const { lang } = useLanguage()
  const { data: content } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  const booking = (content?.['home.consult.bookingUrl']?.en || content?.['home.consult.bookingUrl']?.ar || '').trim()
  const wa = resolveWhatsapp(content)
  const waText = encodeURIComponent(pick(lang, 'مرحبًا، أرغب في حجز استشارة مجانية لمدة 15 دقيقة بخصوص بحثي.', 'Hello, I would like to book a free 15-minute consultation about my research.'))
  const href = booking ? booking : wa ? `https://wa.me/${wa}?text=${waText}` : '/contact'
  const external = href.startsWith('http')
  return (
    <div className="px-4 py-12 md:px-16 md:py-16">
      <Reveal className="relative mx-auto flex max-w-7xl flex-col items-center gap-5 overflow-hidden rounded-[32px] bg-gold-light px-6 py-10 text-center md:flex-row md:justify-between md:px-14 md:py-14 md:text-start">
        <div className="pointer-events-none absolute -bottom-16 h-56 w-56 rounded-full bg-white/25 blur-3xl ltr:right-10 rtl:left-10" />
        <div className="relative">
          <div className="font-heading text-[26px] font-bold text-ink md:text-[38px]">{pick(lang, 'غير متأكد من أين تبدأ؟', 'Not sure where to start?')}</div>
          <p className="mt-1.5 text-[15px] text-navy/80">{pick(lang, 'احجز استشارة مجانية لمدة 15 دقيقة، ونرسم معك خطة بحثك.', 'Book a free 15-minute consultation and we’ll map out your research plan.')}</p>
        </div>
        {external ? (
          <a href={href} target="_blank" rel="noreferrer" className="relative shrink-0 rounded-full bg-ink px-8 py-4 text-[15.5px] font-bold text-white no-underline transition-colors hover:bg-navy hover:text-white">
            {pick(lang, 'احجز استشارتك المجانية', 'Book your free consultation')}
          </a>
        ) : (
          <Link to={href} className="relative shrink-0 rounded-full bg-ink px-8 py-4 text-[15.5px] font-bold text-white no-underline transition-colors hover:bg-navy hover:text-white">
            {pick(lang, 'احجز استشارتك المجانية', 'Book your free consultation')}
          </Link>
        )}
      </Reveal>
    </div>
  )
}

// ── 7. FAQ (+ FAQPage structured data for search engines) ────────────────
// The questions live in lib/homeContent, shared with the build-time prerender.
export function FaqSection() {
  const { lang } = useLanguage()
  const [open, setOpen] = useState<number | null>(0)
  // Skipped when the prerendered HTML already carries this page's FAQPage.
  useJsonLd(faqJsonLd(lang))
  return (
    <div id="faq" className="px-4 py-12 md:px-16 md:py-20">
      <SectionHead eyebrow={pick(lang, 'الأسئلة الشائعة', 'FAQ')} title={pick(lang, 'إجابات لأكثر ما يُسأل عنه', 'Answers to common questions')} />
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        {FAQ.map((f, i) => {
          const [q, a] = f[lang]
          const isOpen = open === i
          return (
            <div key={i} className={`overflow-hidden rounded-[20px] border transition-colors ${isOpen ? 'border-navy/30 bg-bg-soft' : 'border-border bg-white'}`}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start text-[15px] font-semibold text-navy"
              >
                {q}
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[18px] transition-all duration-300 ${isOpen ? 'rotate-45 bg-navy text-white' : 'bg-bg-soft'}`}>+</span>
              </button>
              <div className={`grid transition-[grid-template-rows] duration-300 ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden">
                  <p className="px-5 pb-5 text-[14.5px] leading-8 text-muted">{a}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
