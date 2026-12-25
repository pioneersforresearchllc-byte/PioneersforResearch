import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { fetchSiteContent, useContentText } from '@/lib/content'
import { detailsFor, sdText } from '@/lib/serviceDetails'
import { CheckItem, DetailsDialog, lines } from '@/components/DetailsDialog'
import { listServices, type Service } from '@/lib/services'
import { listTeamMembers } from '@/lib/team'
import { Reveal } from '@/components/Reveal'
import { pushTagEvent } from '@/lib/googleTag'
import { leadSourceLine } from '@/lib/attribution'
import {
  ConsultCta,
  ExpertTeam,
  FaqSection,
  ProofNumbers,
  TestimonialsSection,
  TrustBadges,
  HeroTrustLine,
} from '@/components/home/HomeExtras'
import { HeroScene3D, JourneyShowcase, TiltCard } from '@/components/home/Future'
import { SiteComments } from '@/components/SiteComments'
import { AudienceSection } from '@/components/AudienceSection'
import { buttonClasses } from '@/components/ui/Button'
import { GatedPrice } from '@/components/GatedPrice'
import { stripMarkdown } from '@/components/Markdown'
import { Icon } from '@/components/ui/Icon'
import { PageHero } from '@/components/PageHero'

type TeamEntry = { name: string; role: string; bio: string }

// Team comes from the admin-managed table; empty until the owner adds members
// (callers hide the team block then).
export function useTeam(lang: 'ar' | 'en', t: (key: 'team.sara.role' | 'team.khalid.role' | 'team.mona.role' | 'team.faisal.role') => string): TeamEntry[] {
  const { data } = useQuery({ queryKey: ['team-members'], queryFn: listTeamMembers })
  if (data && data.length > 0) {
    return data.map((m) => ({
      name: m.name,
      role: (lang === 'ar' ? m.title_ar : m.title_en) ?? '',
      bio: (lang === 'ar' ? m.bio_ar : m.bio_en) ?? '',
    }))
  }
  // No placeholder people: showing invented names would mislead visitors.
  void t
  return []
}

export function formatSar(cents: number, t: ReturnType<typeof useLanguage>['t']) {
  if (cents === 0) return t('course.free')
  return <GatedPrice cents={cents} />
}

function Stars({ avg }: { avg: number }) {
  const rounded = Math.round(avg)
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`text-[15px] ${n <= rounded ? 'text-gold' : 'text-border'}`}>
          ★
        </span>
      ))}
    </div>
  )
}

export interface CourseCard {
  id: string
  title: string
  description: string
  title_en: string | null
  description_en: string | null
  duration_label: string
  price_cents: number
  original_price_cents: number | null
  kind: 'course' | 'program'
  code_only: boolean
  image_url: string | null
  avg_rating: number
  rating_count: number
}

export function useCourses() {
  return useQuery({
    queryKey: ['marketing-courses'],
    queryFn: async (): Promise<CourseCard[]> => {
      const { data: courses, error } = await supabase
        .from('courses')
        // select('*') (not an explicit column list) so a not-yet-migrated
        // `code_only` column can never break this query on the live site — it's
        // simply absent (→ treated as a normal priced course) until 0045 runs.
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      if (!courses?.length) return []

      const { data: stats } = await supabase
        .from('course_stats')
        .select('course_id, avg_rating, rating_count')
        .in(
          'course_id',
          courses.map((c) => c.id),
        )
      const statsById = new Map((stats ?? []).map((s) => [s.course_id, s]))

      return courses.map((c) => ({
        ...c,
        avg_rating: Number(statsById.get(c.id)?.avg_rating ?? 0),
        rating_count: statsById.get(c.id)?.rating_count ?? 0,
      }))
    },
  })
}

interface ArticlePreview {
  id: string
  title: string
  content: string
  title_en: string | null
  content_en: string | null
  image_url: string | null
  likes_count: number
  comments_count: number
  author_name: string
}

function useArticlePreviews() {
  return useQuery({
    queryKey: ['marketing-articles'],
    queryFn: async (): Promise<ArticlePreview[]> => {
      const { data, error } = await supabase
        .from('articles')
        .select(
          'id, title, content, title_en, content_en, image_url, likes_count, author:profiles!articles_author_id_fkey(name), article_comments(count)',
        )
        .order('created_at', { ascending: false })
        .limit(3)
      if (error) throw error
      return (data ?? []).map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        title_en: a.title_en,
        content_en: a.content_en,
        image_url: a.image_url,
        likes_count: a.likes_count,
        author_name: (a.author as unknown as { name: string } | null)?.name ?? '',
        comments_count: (a.article_comments as unknown as { count: number }[] | null)?.[0]?.count ?? 0,
      }))
    },
  })
}

/** Start-aligned section heading used on the light sections of the homepage. */
export function SectionTitle({ eyebrow, title, as: Tag = 'h2', dark }: { eyebrow?: string; title: string; as?: 'h1' | 'h2'; dark?: boolean }) {
  return (
    <div className="mx-auto mb-10 max-w-7xl">
      {eyebrow && (
        <div className={`mb-3 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[13px] font-semibold ${dark ? 'border border-gold/35 bg-gold/10 text-gold-light' : 'bg-gold/12 text-accent'}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-gold" /> {eyebrow}
        </div>
      )}
      <Tag className={`font-heading font-bold leading-tight ${dark ? 'text-[30px] text-white md:text-[48px]' : 'text-[28px] text-navy md:text-[42px]'}`}>{title}</Tag>
    </div>
  )
}

// Shared card grid for the two public offering sections (courses and
// programs) — both are the same underlying row type, only labelled and
// filtered differently.
export function OfferingSection({
  id,
  eyebrow,
  title,
  empty,
  ctaLabel,
  items,
  soft,
  asPage,
}: {
  id: string
  eyebrow?: string
  title: string
  empty: string
  ctaLabel: string
  items: CourseCard[]
  soft?: boolean
  /** The section is the page's main content (its title becomes the H1). */
  asPage?: boolean
}) {
  const { t, lang } = useLanguage()
  return (
    <>
    {asPage && <PageHero eyebrow={eyebrow} title={title} />}
    <section id={id} className={`ink-surface px-4 py-16 md:px-16 md:py-24 ${soft ? '' : 'glow-bottom'}`}>
      {!asPage && <SectionTitle eyebrow={eyebrow} title={title} dark />}
      {items.length > 0 ? (
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c, i) => (
            <TiltCard key={c.id} delay={(i % 3) * 80} className="flex flex-col">
              {c.image_url ? (
                <img src={c.image_url} className="aspect-[1.9] w-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
              ) : (
                <div className="flex aspect-[1.9] w-full items-center justify-center bg-gradient-to-br from-[#0b1f3a] via-[#14335c] to-[#1c4577] transition-transform duration-500 group-hover:scale-105">
                  <Icon name={c.kind === 'program' ? 'graduation' : 'book'} size={40} stroke={1.5} className="text-[#dfe6f0]" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="font-heading text-[15px] font-bold tracking-[2px] text-gold-light" dir="ltr">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span aria-hidden className="text-[18px] text-white/40 transition-colors group-hover:text-gold-light">{lang === 'ar' ? '↖' : '↗'}</span>
              </div>
              <h3 className="font-heading mb-3 text-[22px] font-bold leading-snug text-white">{lang === 'en' ? c.title_en || c.title : c.title}</h3>
              <p className="mb-4 flex-1 text-[14px] leading-7 text-[#a9b6c9]">
                {lang === 'en' ? c.description_en || c.description : c.description}
              </p>
              {/* No ratings yet → no row (an empty "0.0 (0)" reads as a bad score). */}
              {c.rating_count > 0 && (
                <div className="mb-3 flex items-center gap-2">
                  <Stars avg={c.avg_rating} />
                  <span className="text-[12.5px] text-white/60">
                    {c.avg_rating.toFixed(1)} ({t('course.ratingCount', { count: String(c.rating_count) })})
                  </span>
                </div>
              )}
              <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <div className="text-[13px] font-semibold text-white/65">{c.duration_label}</div>
                <div>
                  {c.code_only ? (
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-semibold text-white">
                      {t('course.codeOnlyBadge')}
                    </span>
                  ) : (
                    <>
                      {c.original_price_cents && c.original_price_cents > c.price_cents && (
                        <span className="me-2 text-[13px] text-white/45 line-through">
                          {formatSar(c.original_price_cents, t)}
                        </span>
                      )}
                      <span className="font-heading text-[19px] font-bold text-gold-light">{formatSar(c.price_cents, t)}</span>
                    </>
                  )}
                </div>
              </div>
              <Link to={`/course/${c.id}`} className={buttonClasses('gold', 'md', 'mt-auto w-full')}>
                {ctaLabel}
                <span aria-hidden className="transition-transform duration-200 group-hover:-translate-x-1 rtl:group-hover:translate-x-1">←</span>
              </Link>
              </div>
            </TiltCard>
          ))}
        </div>
      ) : (
        <div className="text-center text-[14.5px] text-white/55">{empty}</div>
      )}
    </section>
    </>
  )
}

// Paid services (data analysis, proposals…). Same card structure as the
// institution packages: numbered navy header, who-it's-for line, first scope
// items, price box, and a "Details" window (owner-editable content, see
// lib/serviceDetails) plus the request button to the service's own page.
export function ServicesSection({ asPage }: { asPage?: boolean } = {}) {
  const { t, lang } = useLanguage()
  const Heading = asPage ? 'h1' : 'h2'
  const ar = lang === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)
  const ct = useContentText()
  const {
    data: services,
    isPending: servicesPending,
    isError: servicesError,
    refetch: refetchServices,
  } = useQuery({ queryKey: ['marketing-services'], queryFn: listServices })
  const { data: content } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  const [openId, setOpenId] = useState<string | null>(null)

  // Fixed-price packages give a "from" price; otherwise the service's own
  // direct price is shown (with a struck-through original when discounted).
  const priceInfo = (s: Service) => {
    const prices = s.packages.filter((p) => !p.is_custom && p.price_cents != null).map((p) => p.price_cents!)
    if (prices.length > 0) return { from: true, price: Math.min(...prices), original: null as number | null }
    if (s.price_cents != null) return { from: false, price: s.price_cents, original: s.original_price_cents }
    return null
  }
  // JSX, not a template string: formatSar renders the Riyal symbol as an element.
  const priceLabel = (s: Service) => {
    const from = detailsFor(content, s)?.price_from
    if (from)
      return (
        <>
          {t('home.services.from')} {formatSar(from * 100, t)}
        </>
      )
    const info = s.hide_price ? null : priceInfo(s)
    if (!info) return t('home.services.onRequest')
    return (
      <>
        {info.from ? `${t('home.services.from')} ` : ''}
        {formatSar(info.price, t)}
      </>
    )
  }

  const list = services ?? []
  const openIndex = list.findIndex((s) => s.id === openId)
  const open = openIndex >= 0 ? list[openIndex] : null
  const openDetails = open ? detailsFor(content, open) : null

  return (
    <section id="services" className="ink-surface glow-bottom px-4 py-16 md:px-16 md:py-24">
      <div className="mx-auto mb-10 flex max-w-7xl flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1 text-[13px] font-semibold text-gold-light">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-light" /> {t('home.services.eyebrow')}
          </div>
          <Heading className="font-heading text-[30px] font-bold leading-tight text-white md:text-[48px]">{ct('home.services.title')}</Heading>
        </div>
        <p className="max-w-sm text-[15px] leading-7 text-[#a9b6c9]">
          {tx('اختر خدمتك وافتح تفاصيلها: ما تشمله، ما تستلمه، والسعر، ثم اطلبها مباشرة.', 'Pick a service and open it: what’s included, what you receive and the price, then request it directly.')}
        </p>
      </div>
      {list.length > 0 ? (
        // Four services sit best as a 2×2 grid; otherwise three across.
        <div className={`mx-auto grid max-w-7xl grid-cols-1 gap-5 sm:grid-cols-2 ${list.length === 4 ? '' : 'lg:grid-cols-3'}`}>
          {list.map((s, i) => {
            const info = s.hide_price ? null : priceInfo(s)
            const discounted = info && info.original != null && info.original > info.price
            const pct = discounted ? Math.round((1 - info!.price / info!.original!) * 100) : 0
            const d = detailsFor(content, s)
            const duration = d ? sdText(d, 'duration', ar) : ''
            const audience = d ? sdText(d, 'audience', ar) : ''
            const scope = d ? lines(sdText(d, 'features', ar)).slice(0, 4) : []
            return (
              <TiltCard key={s.id} delay={(i % 3) * 80} className="flex flex-col">
                  <div className="px-6 pb-4 pt-6">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <span className="font-heading text-[15px] font-bold tracking-[2px] text-gold-light" dir="ltr">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {discounted ? (
                        <span className="rounded-full bg-gold px-2.5 py-0.5 text-[11.5px] font-bold text-ink">−{pct}%</span>
                      ) : (
                        <span aria-hidden className="text-[18px] text-white/40 transition-colors group-hover:text-gold-light">{ar ? '↖' : '↗'}</span>
                      )}
                    </div>
                    <h3 className="font-heading text-[22px] font-bold leading-snug text-white">{ar ? s.title : s.title_en || s.title}</h3>
                    {duration && (
                      <div className="mt-2 flex items-center gap-1.5 text-[13px] text-white/65">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 7v5l3 2" />
                        </svg>
                        {duration}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col px-6 pb-6">
                    {d ? (
                      <>
                        {audience && <p className="mb-4 border-b border-white/10 pb-4 text-[13.5px] leading-7 text-[#a9b6c9]">{audience}</p>}
                        <ul className="mb-5 flex flex-1 flex-col gap-2.5">
                          {scope.map((f) => (
                            <CheckItem key={f} dark>
                              {f}
                            </CheckItem>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p className="mb-4 line-clamp-4 flex-1 text-[14px] leading-7 text-[#a9b6c9]">{ar ? s.description : s.description_en || s.description}</p>
                    )}
                    <div className="mb-4 flex items-baseline justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                      {d?.price_from ? (
                        <>
                          <span className="text-[12.5px] text-white/60">{t('home.services.from')}</span>
                          <span className="font-heading text-[19px] font-bold text-gold-light">{formatSar(d.price_from * 100, t)}</span>
                        </>
                      ) : info ? (
                        <>
                          <span className="text-[12.5px] text-white/60">{info.from ? t('home.services.from') : tx('السعر', 'Price')}</span>
                          <span className="flex items-baseline gap-2">
                            {discounted && <span className="text-[13px] text-white/45 line-through">{formatSar(info.original!, t)}</span>}
                            <span className="font-heading text-[19px] font-bold text-gold-light">{formatSar(info.price, t)}</span>
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[12.5px] text-white/60">{tx('التسعير', 'Pricing')}</span>
                          <span className="text-[14.5px] font-bold text-white">{t('home.services.onRequest')}</span>
                        </>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {d ? (
                        <button type="button" onClick={() => setOpenId(s.id)} className={buttonClasses('glass', 'md')}>
                          {tx('افتح الخدمة', 'Open service')}
                        </button>
                      ) : (
                        <Link to={`/quote?service=${encodeURIComponent(s.slug)}`} className={buttonClasses('glass', 'md')}>
                          {tx('اطلب عرض سعر', 'Request a quote')}
                        </Link>
                      )}
                      <Link to={`/service/${s.slug}`} className={buttonClasses('gold', 'md')}>
                        {t('home.services.cta')}
                      </Link>
                    </div>
                  </div>
              </TiltCard>
            )
          })}
        </div>
      ) : servicesPending ? (
        // Loading placeholders, so a slow connection never reads as "no services".
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((k) => (
            <div key={k} className="h-72 animate-pulse rounded-[26px] border border-white/10 bg-white/[0.04]" />
          ))}
        </div>
      ) : servicesError ? (
        <div className="text-center text-[14.5px] text-white/70">
          {tx('تعذّر تحميل الخدمات، تحقق من اتصالك.', 'Couldn’t load services. Check your connection.')}{' '}
          <button type="button" onClick={() => void refetchServices()} className="font-semibold text-gold-light underline">
            {tx('إعادة المحاولة', 'Try again')}
          </button>
        </div>
      ) : (
        <div className="text-center text-[14.5px] text-white/55">{t('home.services.empty')}</div>
      )}
      {open && openDetails && (
        <DetailsDialog
          index={openIndex}
          title={ar ? open.title : open.title_en || open.title}
          subtitle={sdText(openDetails, 'audience', ar)}
          facts={[
            { k: tx('المدة', 'Duration'), v: sdText(openDetails, 'duration', ar) },
            { k: tx('طريقة التقديم', 'Delivery'), v: sdText(openDetails, 'format', ar) },
            { k: tx('التسعير', 'Pricing'), v: priceLabel(open) },
          ]}
          overviewLabel={tx('نبذة عن الخدمة', 'OVERVIEW')}
          description={sdText(openDetails, 'overview', ar) || (ar ? open.description : open.description_en || open.description)}
          blocks={[
            { icon: 'book', title: tx('ما تشمله الخدمة', 'What’s included'), text: sdText(openDetails, 'features', ar) },
            { icon: 'package', title: tx('المخرجات والتسليمات', 'Deliverables'), text: sdText(openDetails, 'deliverables', ar) },
            { icon: 'shield', title: tx('التزاماتنا', 'Our commitments'), text: sdText(openDetails, 'our_commitments', ar), tone: 'navy' },
            { icon: 'user', title: tx('التزاماتك', 'Your commitments'), text: sdText(openDetails, 'client_commitments', ar), tone: 'navy' },
            { icon: 'file', title: tx('الشروط والأحكام', 'Terms & conditions'), text: sdText(openDetails, 'terms', ar), tone: 'gold', wide: true },
          ]}
          footerText={tx('نرسل لك عرض سعر وخطة زمنية تناسب طلبك قبل البدء.', 'We send you a quote and timeline for your request before starting.')}
          cta={{ label: tx('اطلب هذه الخدمة', 'Request this service'), to: `/service/${open.slug}` }}
          onClose={() => setOpenId(null)}
        />
      )}
    </section>
  )
}

export function MarketingHome() {
  const { profile, session } = useAuth()
  const { t, lang } = useLanguage()
  const ct = useContentText()
  const { data: courses } = useCourses()
  const { data: articles } = useArticlePreviews()
  const isTeacherSession = profile?.role === 'teacher'
  // Code-only courses belong to a partner cohort (joined via a shared link +
  // code); they stay listed on /courses but not on the homepage.
  const homeCourses = (courses ?? []).filter((c) => c.kind === 'course' && !c.code_only)

  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactMessage, setContactMessage] = useState('')
  const [contactError, setContactError] = useState('')
  const [contactSubmitted, setContactSubmitted] = useState(false)

  const submitContact = async (e: FormEvent) => {
    e.preventDefault()
    setContactError('')
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) {
      setContactError(t('home.contact.error'))
      return
    }
    const { error } = await supabase.from('contact_messages').insert({
      name: contactName.trim(),
      email: contactEmail.trim(),
      message: `${contactMessage.trim()}\n\n${leadSourceLine(lang)}`,
    })
    if (error) {
      setContactError(t('home.contact.errorSubmit'))
      return
    }
    pushTagEvent('generate_lead')
    setContactSubmitted(true)
  }

  return (
    <div>
      {/* HERO — dark "ink" stage with the 3D atom */}
      <section className="ink-surface overflow-hidden px-4 pb-14 pt-10 md:px-16 md:pb-20 md:pt-16">
        <div className="relative mx-auto grid max-w-7xl items-center gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
          <div className="rise-in relative">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1.5 text-[13px] font-semibold text-gold-light">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-light" />
              {lang === 'en' ? 'Train · Research · Publish' : 'تدريب · بحث · نشر'}
            </div>
            <p className={`font-heading mb-5 font-bold leading-[1.1] text-white ${lang === 'en' ? 'text-[40px] sm:text-[52px] xl:text-[64px]' : 'text-[44px] sm:text-[58px] xl:text-[76px]'}`}>
              {lang === 'en' ? 'Your research starts here.' : 'بحثك يبدأ هنا.'}
              <br />
              {lang === 'en' ? 'And reaches ' : 'ويصل '}
              <span className="text-gold-light">{lang === 'en' ? 'publication-ready.' : 'جاهزًا للنشر.'}</span>
            </p>
            <h1 className="mb-3 text-[18px] font-semibold leading-8 text-white/90 md:text-[21px]">{ct('home.hero.title')}</h1>
            <p className="mb-8 max-w-2xl text-[15.5px] leading-8 text-[#a9b6c9] md:text-[17px]">{ct('home.hero.subtitle')}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/quote" className={buttonClasses('gold', 'lg')}>
                {t('quote.cta')}
                <span aria-hidden>{lang === 'en' ? '→' : '←'}</span>
              </Link>
              <Link to="/book" className={buttonClasses('glass', 'lg')}>
                {t('book.cta')}
              </Link>
              {!session ? (
                <Link to="/register" className="px-2 py-2 text-[15px] font-semibold text-white/75 no-underline hover:text-white">
                  {t('nav.register')}
                </Link>
              ) : (
                <a href="#services" className="px-2 py-2 text-[15px] font-semibold text-white/75 no-underline hover:text-white">
                  {t('home.hero.browse')}
                </a>
              )}
              {!isTeacherSession && (
                <a href="#journey" className="px-2 py-2 text-[15px] font-semibold text-white/75 no-underline hover:text-white">
                  {lang === 'en' ? 'See how it works ↓' : 'شاهد كيف نعمل ↓'}
                </a>
              )}
            </div>
            <HeroTrustLine dark />
          </div>
          <HeroScene3D />
        </div>
      </section>

      {/* TRUST BADGES + ACHIEVEMENT NUMBERS (owner-entered; hidden until set) */}
      <TrustBadges />
      <ProofNumbers />

      {/* SERVICES — right after the hero: what we do, and the way into each */}
      {!isTeacherSession && <ServicesSection />}

      {/* YOUR JOURNEY — interactive steps, each with a way to start a request */}
      {!isTeacherSession && <JourneyShowcase />}

      {/* ABOUT — heading beside the text instead of a centred wall of copy */}
      <section id="about" className="px-4 py-16 md:px-16 md:py-24">
        <Reveal className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-gold/12 px-3.5 py-1 text-[13px] font-semibold text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> {ct('home.about.eyebrow')}
            </div>
            <h2 className="font-heading text-[30px] font-bold leading-tight text-navy md:text-[44px]">{ct('home.about.title')}</h2>
          </div>
          <p className="self-end text-[16.5px] leading-[2.1] text-muted-2 md:text-[18px]">{ct('home.about.body')}</p>
        </Reveal>
      </section>

      {/* EXPERT TEAM — real members only */}
      <ExpertTeam />

      {/* WHO WE SERVE — individuals & institutions */}
      {!isTeacherSession && <AudienceSection />}

      {/* TESTIMONIALS (approved only) */}
      <TestimonialsSection />

      {/* FREE CONSULTATION */}
      {!isTeacherSession && <ConsultCta />}

      {/* COURSES */}
      {/* Hidden while there is nothing to show: an empty "no courses yet" block reads as an inactive site. */}
      {!isTeacherSession && homeCourses.length > 0 && (
        <OfferingSection
          id="courses"
          soft
          eyebrow={ct('home.courses.eyebrow')}
          title={ct('home.courses.title')}
          empty={t('home.courses.empty')}
          ctaLabel={t('home.courses.subscribe')}
          items={homeCourses}
        />
      )}

      {/* RESOURCES — only once articles exist */}
      {articles && articles.length > 0 && (
      <div id="resources" className="px-4 py-14 md:px-16 md:py-24">
        <SectionTitle eyebrow={ct('home.resources.eyebrow')} title={ct('home.resources.title')} />
        {articles && articles.length > 0 ? (
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <div
                key={a.id}
                className="flex flex-col rounded-[24px] border border-border p-6.5 transition-all duration-300 hover:-translate-y-1.5 hover:border-navy/30 hover:shadow-[0_24px_50px_-24px_rgba(11,31,58,0.35)]"
              >
                {a.image_url && (
                  <img src={a.image_url} className="mb-4 block aspect-[1.8] w-full rounded-2xl object-cover" alt="" />
                )}
                <div className="mb-2.5 text-[12.5px] font-semibold text-accent">
                  {t('home.byAuthor', {
                    name: a.author_name || (lang === 'en' ? 'Pioneers Consulting for Training and Research team' : 'فريق الرواد الاستشارية للتدريب والأبحاث'),
                  })}
                </div>
                <h3 className="mb-2.5 text-[16.5px] leading-[1.6] text-navy">
                  {lang === 'en' ? a.title_en || a.title : a.title}
                </h3>
                <p className="mb-4 flex-1 text-[13.5px] leading-[1.8] text-muted">
                  {stripMarkdown(lang === 'en' ? a.content_en || a.content : a.content).slice(0, 140)}…
                </p>
                <div className="flex items-center justify-between">
                  <Link to={`/article/${a.id}`} className={buttonClasses('outline', 'sm')}>
                    {t('home.resources.readArticle')}
                  </Link>
                  {/* Counts only once there's something to count. */}
                  <div className="flex gap-2.5 text-xs text-muted">
                    {a.likes_count > 0 && (
                      <span>
                        {a.likes_count} {t('home.resources.likes')}
                      </span>
                    )}
                    {a.comments_count > 0 && (
                      <span>
                        {a.comments_count} {t('home.resources.comments')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-[14.5px] text-faint">{t('home.resources.empty')}</div>
        )}
        {articles && articles.length > 0 && (
          <div className="mt-10 text-center">
            <Link to="/articles" className={buttonClasses('outline', 'md')}>
              {lang === 'en' ? 'View all articles' : 'عرض كل المقالات'}
            </Link>
          </div>
        )}
      </div>
      )}

      {/* FAQ */}
      <FaqSection />

      {/* COMMUNITY / PUBLIC COMMENTS WALL */}
      <SiteComments />

      {/* CONTACT */}
      <div id="contact" className="ink-surface overflow-hidden px-4 py-16 text-white md:px-16 md:py-24">
        <div className="relative mx-auto max-w-130">
          <div className="mb-9 text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1 text-[13px] font-semibold text-gold-light">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-light" /> {ct('home.contact.eyebrow')}
            </div>
            <h2 className="font-heading text-[28px] font-bold md:text-[40px]">{ct('home.contact.title')}</h2>
          </div>
          {contactSubmitted ? (
            <div className="rounded-lg border border-white/20 bg-white/8 p-6 text-center text-[15px]">
              {t('home.contact.success')}
            </div>
          ) : (
            <form onSubmit={submitContact} className="flex flex-col gap-3.5">
              <input
                type="text"
                aria-label={t('home.contact.namePh')}
                autoComplete="name"
                placeholder={t('home.contact.namePh')}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="rounded-2xl border border-white/20 bg-white/[0.05] px-4 py-3.5 text-[14.5px] text-white placeholder:text-white/60 focus:border-gold-light"
              />
              <input
                type="email"
                aria-label={t('home.contact.emailPh')}
                autoComplete="email"
                placeholder={t('home.contact.emailPh')}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="rounded-2xl border border-white/20 bg-white/[0.05] px-4 py-3.5 text-[14.5px] text-white placeholder:text-white/60 focus:border-gold-light"
              />
              <textarea
                aria-label={t('home.contact.messagePh')}
                placeholder={t('home.contact.messagePh')}
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                rows={4}
                className="resize-y rounded-2xl border border-white/20 bg-white/[0.05] px-4 py-3.5 text-[14.5px] text-white placeholder:text-white/60 focus:border-gold-light"
              />
              {contactError && <div className="text-[13.5px] text-[#e8b4ac]">{contactError}</div>}
              <button
                type="submit"
                className="rounded-full bg-gold py-3.5 text-[15px] font-bold text-ink hover:bg-gold-light"
              >
                {t('home.contact.send')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
