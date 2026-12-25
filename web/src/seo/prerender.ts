// Build-time prerender for search and AI answer engines.
//
// The site is a client-rendered SPA: without this, every URL downloads the
// same empty shell, and crawlers that do not run JavaScript (GPTBot,
// ClaudeBot, PerplexityBot, most link previews) see no content, and a
// homepage canonical on every page. scripts/prerender.mjs loads this module
// after `vite build` and writes, for each public route, an HTML file with that
// page's own <head> (title, description, canonical, Open Graph, JSON-LD) and
// its text as plain semantic HTML inside #root. React replaces #root on mount,
// so visitors see the normal app; the static copy is what crawlers read (and
// what shows if the script bundle fails to load).
//
// Content comes from the same sources as the pages: the translations / site
// copy modules, plus the public rows the anonymous key can read (so RLS keeps
// anything unpublished out). It also produces sitemap.xml, llms.txt and
// llms-full.txt. Browser-safe code only (no Node APIs): file writing lives in
// the runner script.

import { translations } from '@/lib/translations'
import { FAQ, HOW_STEPS } from '@/lib/homeContent'
import { INST_AUDIENCES, INST_HEALTH_NOTES, INST_HEALTH_TOPICS, INST_OFFERINGS, INST_STEPS } from '@/lib/institutionsContent'
import { detailsFor, sdText } from '@/lib/serviceDetails'
import { featureLines, pkgText, resolveOrgPackages } from '@/lib/orgPackages'
import { resolveMission, resolveSlogan, resolveVision } from '@/lib/visionMission'
import { pricingGateOn, resolveSocialLink, resolveWhatsapp, SOCIAL_KEYS, type ContentMap } from '@/lib/content'
import { PRIVACY, REFUND, TERMS, type Doc } from '@/lib/legalDocs'
import { TERMS_VERSION } from '@/lib/legal'
import { CPD_POLICY, CPD_POLICY_VERSION } from '@/lib/cpdPolicy'
import { CONSULTANT_AGREEMENT, CONSULTANT_AGREEMENT_VERSION } from '@/lib/consultantAgreement'
import { stripMarkdown, toHtml } from '@/components/Markdown'
import { PAGE_META, titleWithBrand } from '@/seo/meta'
import {
  BRAND_AR,
  BRAND_EN,
  LEGAL_NAME,
  OG_IMAGE,
  ORG_DESCRIPTION_AR,
  ORG_DESCRIPTION_EN,
  ORG_ID,
  REGISTRATION,
  SITE_URL,
  SUPPORT_EMAIL,
  WEBSITE_ID,
  organizationNode,
  websiteNode,
} from '@/seo/site'

// ── Types ───────────────────────────────────────────────────────────────────

type Json = Record<string, unknown>

interface SvcRow {
  id: string
  slug: string
  title: string
  title_en: string | null
  description: string | null
  description_en: string | null
  image_url: string | null
  price_cents: number | null
  original_price_cents: number | null
  hide_price: boolean | null
  created_at?: string | null
  updated_at?: string | null
}
interface PkgRow {
  service_id: string
  title: string
  price_cents: number | null
  is_custom: boolean
}
interface CourseRow {
  id: string
  title: string
  description: string | null
  title_en: string | null
  description_en: string | null
  duration_label: string | null
  price_cents: number
  image_url: string | null
  kind: 'course' | 'program' | null
  code_only?: boolean | null
  created_at: string
  updated_at?: string | null
}
interface StatRow {
  course_id: string
  avg_rating: number | string | null
  rating_count: number | null
}
interface ArticleRow {
  id: string
  title: string
  content: string
  title_en: string | null
  content_en: string | null
  image_url: string | null
  created_at: string
  updated_at?: string | null
  status?: string | null
}
interface TeamRow {
  name: string
  title_ar: string | null
  title_en: string | null
  bio_ar: string | null
  bio_en: string | null
  photo_url?: string | null
}

type Crumb = { name: string; path: string }

/** Content blocks, rendered both as HTML (the page) and Markdown (llms-full.txt). */
type Block =
  | { t: 'h'; level: 1 | 2 | 3; text: string; href?: string }
  | { t: 'p'; text: string }
  | { t: 'ul' | 'ol'; items: string[] }
  | { t: 'links'; items: { href: string; text: string; note?: string }[] }
  | { t: 'dl'; items: [string, string][] }
  | { t: 'md'; md: string }
  | { t: 'en'; blocks: Block[] }

export interface PrPage {
  path: string
  title: string
  description: string
  image?: string
  ogType: 'website' | 'article'
  published?: string
  modified?: string
  lastmod: string
  priority: string
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly'
  /** Content changed in the last few days (submitted to IndexNow). */
  fresh: boolean
  /** Page-specific JSON-LD nodes (WebPage, BreadcrumbList, Service, …). */
  graph: Json[]
  blocks: Block[]
  crumbs: Crumb[]
  /** Include the page text in llms-full.txt. */
  llm: boolean
}

export interface PrSite {
  pages: PrPage[]
  siteGraph: Json
  xHandle: string
  /** Bare international digits, or '' when not set. */
  whatsapp: string
  llmsTxt: string
  llmsFullTxt: string
  sitemapXml: string
}

// ── Helpers ─────────────────────────────────────────────────────────────────

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()
const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…')
const lineList = (text: string | null | undefined) =>
  (text ?? '')
    .split('\n')
    .map((l) => l.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean)
const paras = (text: string | null | undefined): Block[] =>
  (text ?? '')
    .split(/\n{2,}|\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => ({ t: 'p' as const, text: l }))
const day = (iso: string | null | undefined, fallback: string) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : fallback)
const abs = (path: string) => SITE_URL + path
const t = (key: keyof typeof translations, lang: 'ar' | 'en' = 'ar') => translations[key][lang]
const withBrand = (name: string) => titleWithBrand(name, 'ar')
const jsonForScript = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')

async function rest<T>(base: string | undefined, key: string | undefined, query: string): Promise<T[]> {
  if (!base || !key) return []
  try {
    const res = await fetch(`${base}/rest/v1/${query}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data) ? (data as T[]) : []
  } catch {
    return []
  }
}

// ── Rendering ───────────────────────────────────────────────────────────────

function blocksToHtml(blocks: Block[]): string {
  return blocks
    .map((b) => {
      switch (b.t) {
        case 'h': {
          const inner = b.href ? `<a href="${esc(b.href)}">${esc(b.text)}</a>` : esc(b.text)
          return `<h${b.level}>${inner}</h${b.level}>`
        }
        case 'p':
          return `<p>${esc(b.text)}</p>`
        case 'ul':
        case 'ol':
          return b.items.length ? `<${b.t}>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</${b.t}>` : ''
        case 'links':
          return b.items.length
            ? `<ul>${b.items.map((i) => `<li><a href="${esc(i.href)}">${esc(i.text)}</a>${i.note ? ` — ${esc(i.note)}` : ''}</li>`).join('')}</ul>`
            : ''
        case 'dl':
          return b.items.length ? `<dl>${b.items.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''
        case 'md':
          return `<div class="pr-md">${toHtml(b.md)}</div>`
        case 'en':
          return `<section lang="en" dir="ltr" class="pr-en">${blocksToHtml(b.blocks)}</section>`
      }
    })
    .join('\n')
}

function blocksToMd(blocks: Block[]): string {
  return blocks
    .map((b) => {
      switch (b.t) {
        case 'h':
          return `${'#'.repeat(b.level + 1)} ${b.href ? `[${b.text}](${abs(b.href)})` : b.text}`
        case 'p':
          return b.text
        case 'ul':
          return b.items.map((i) => `- ${i}`).join('\n')
        case 'ol':
          return b.items.map((i, n) => `${n + 1}. ${i}`).join('\n')
        case 'links':
          return b.items.map((i) => `- [${i.text}](${i.href.startsWith('http') ? i.href : abs(i.href)})${i.note ? `: ${i.note}` : ''}`).join('\n')
        case 'dl':
          return b.items.map(([k, v]) => `- ${k}: ${v}`).join('\n')
        case 'md':
          return b.md.trim()
        case 'en':
          return blocksToMd(b.blocks)
      }
    })
    .filter(Boolean)
    .join('\n\n')
}

const NAV: Crumb[] = [
  { name: 'الرئيسية', path: '/' },
  { name: 'من نحن', path: '/about' },
  { name: 'الخدمات', path: '/services' },
  { name: 'الدورات', path: '/courses' },
  { name: 'المقالات', path: '/articles' },
  { name: 'للمؤسسات', path: '/institutions' },
  { name: 'التعليم المستمر', path: '/cpd' },
  { name: 'احجز موعدًا', path: '/book' },
  { name: 'اطلب عرض سعر', path: '/quote' },
  { name: 'تواصل معنا', path: '/contact' },
]

const FOOTER_LINKS: Crumb[] = [
  { name: 'الشروط والأحكام', path: '/terms' },
  { name: 'سياسة الخصوصية', path: '/privacy' },
  { name: 'سياسة الإلغاء وعدم الاسترداد', path: '/refund' },
  { name: 'سياسة الإفصاح وتضارب المصالح', path: '/disclosure-policy' },
  { name: 'التحقق من الشهادات', path: '/verify' },
  { name: 'انضم إلينا مدرّبًا', path: '/teacher-apply' },
  { name: 'تسجيل جهة', path: '/register-institution' },
]

/** The static body placed inside #root. */
export function renderBody(page: PrPage, whatsapp: string): string {
  const crumbs =
    page.crumbs.length > 1
      ? `<nav aria-label="مسار الصفحة" class="pr-crumbs"><ol>${page.crumbs
          .map((c, i) => (i === page.crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${esc(c.path)}">${esc(c.name)}</a></li>`))
          .join('')}</ol></nav>`
      : ''
  const contact = [
    `<a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>`,
    whatsapp ? `واتساب: <a href="https://wa.me/${esc(whatsapp)}" dir="ltr">+${esc(whatsapp)}</a>` : '',
  ]
    .filter(Boolean)
    .join(' — ')
  return `<div id="pr-static" class="pr">
<header class="pr-head"><a href="/" class="pr-brand"><img src="/logo.png" alt="" width="40" height="40" /> ${esc(BRAND_AR)}</a>
<nav aria-label="القائمة الرئيسية"><ul>${NAV.map((n) => `<li><a href="${n.path}">${esc(n.name)}</a></li>`).join('')}</ul></nav></header>
${crumbs}
<main>
${blocksToHtml(page.blocks)}
</main>
<footer class="pr-foot">
<p><strong>${esc(BRAND_AR)}</strong> (${esc(BRAND_EN)}) — ${esc(LEGAL_NAME)}، جدة، المملكة العربية السعودية. ترخيص وزارة الاستثمار ${REGISTRATION.misaLicense} — الرقم الموحّد ${REGISTRATION.unifiedNumber}.</p>
<p>${contact}</p>
<ul>${FOOTER_LINKS.map((n) => `<li><a href="${n.path}">${esc(n.name)}</a></li>`).join('')}</ul>
</footer>
</div>`
}

/** The <head> SEO block for a page (replaces index.html's seo:start…seo:end). */
export function renderHead(page: PrPage, site: PrSite): string {
  const url = abs(page.path === '/' ? '/' : page.path)
  const image = page.image || OG_IMAGE
  const lines = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${page.ogType}" />`,
    `<meta property="og:site_name" content="${esc(BRAND_AR)}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    ...(image === OG_IMAGE ? [`<meta property="og:image:width" content="1200" />`, `<meta property="og:image:height" content="630" />`] : []),
    `<meta property="og:image:alt" content="${esc(page.title)}" />`,
    `<meta property="og:locale" content="ar_SA" />`,
    `<meta property="og:locale:alternate" content="en_US" />`,
    ...(page.ogType === 'article' && page.published ? [`<meta property="article:published_time" content="${esc(page.published)}" />`] : []),
    ...(page.ogType === 'article' && page.modified ? [`<meta property="article:modified_time" content="${esc(page.modified)}" />`] : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(site.xHandle ? [`<meta name="twitter:site" content="@${esc(site.xHandle)}" />`] : []),
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
    `<meta name="twitter:description" content="${esc(page.description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    `<meta name="twitter:image:alt" content="${esc(page.title)}" />`,
    `<script type="application/ld+json" id="ld-site">${jsonForScript(site.siteGraph)}</script>`,
    `<script type="application/ld+json" data-pr="${esc(page.path)}">${jsonForScript({ '@context': 'https://schema.org', '@graph': page.graph })}</script>`,
  ]
  return lines.join('\n    ')
}

// ── Structured data builders ────────────────────────────────────────────────

function breadcrumbNode(path: string, crumbs: Crumb[]): Json {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${abs(path)}#breadcrumb`,
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.path === '/' ? '/' : c.path) })),
  }
}

function webPageNode(
  page: Pick<PrPage, 'path' | 'title' | 'description' | 'image' | 'lastmod' | 'crumbs'>,
  type: string | string[] = 'WebPage',
  extra: Json = {},
): Json {
  const url = abs(page.path === '/' ? '/' : page.path)
  return {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    inLanguage: 'ar',
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORG_ID },
    ...(page.image ? { primaryImageOfPage: { '@type': 'ImageObject', url: page.image } } : {}),
    dateModified: page.lastmod,
    ...(page.crumbs.length > 1 ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
    ...extra,
  }
}

// ── Site builder ────────────────────────────────────────────────────────────

export async function buildSite(opts: { supabaseUrl?: string; supabaseKey?: string; today: string }): Promise<PrSite> {
  const { supabaseUrl: base, supabaseKey: key, today } = opts
  const freshSince = new Date(Date.parse(today) - 3 * 86400000).toISOString().slice(0, 10)
  const isFresh = (d: string) => d >= freshSince

  const [contentRows, services, packages, courses, stats, articlesRaw, team] = await Promise.all([
    rest<{ key: string; value_ar: string | null; value_en: string | null }>(base, key, 'site_content?select=key,value_ar,value_en'),
    rest<SvcRow>(base, key, 'services?select=*&active=eq.true&order=sort_order'),
    rest<PkgRow>(base, key, 'service_packages?select=*&order=sort_order'),
    rest<CourseRow>(base, key, 'courses?select=*&order=created_at.desc'),
    rest<StatRow>(base, key, 'course_stats?select=course_id,avg_rating,rating_count'),
    rest<ArticleRow>(base, key, 'articles?select=*&order=created_at.desc'),
    rest<TeamRow>(base, key, 'team_members?select=*&active=eq.true&order=sort_order'),
  ])

  const content: ContentMap = {}
  for (const r of contentRows) content[r.key] = { ar: r.value_ar, en: r.value_en }
  const ct = (k: keyof typeof translations) => {
    const v = content[k]?.ar
    return v && v.trim() ? v : t(k)
  }
  const ctEn = (k: keyof typeof translations) => {
    const v = content[k]?.en
    return v && v.trim() ? v : t(k, 'en')
  }
  const gate = pricingGateOn(content)
  const whatsapp = resolveWhatsapp(content)
  const sameAs = SOCIAL_KEYS.map((k) => resolveSocialLink(content, k).replace(/\?.*$/, '')).filter(Boolean)
  const xLink = resolveSocialLink(content, 'social.x')
  const xHandle = (xLink.match(/(?:x|twitter)\.com\/([A-Za-z0-9_]+)/) ?? [])[1] ?? ''
  const articles = articlesRaw.filter((a) => !a.status || a.status === 'published')
  const statById = new Map(stats.map((s) => [s.course_id, s]))
  const vision = resolveVision(content, 'ar')
  const mission = resolveMission(content, 'ar')
  const slogan = resolveSlogan(content, 'ar')

  const svcPath = (s: SvcRow) => `/service/${s.slug}`
  const svcDesc = (s: SvcRow) => {
    const d = detailsFor(content, s)
    return clean((d && sdText(d, 'overview', true)) || s.description)
  }
  const svcPrice = (s: SvcRow): { price: number; from: boolean } | null => {
    if (gate || s.hide_price) return null
    const d = detailsFor(content, s)
    if (d?.price_from) return { price: d.price_from, from: true }
    const pk = packages.filter((p) => p.service_id === s.id && !p.is_custom && p.price_cents != null).map((p) => p.price_cents!)
    if (pk.length) return { price: Math.min(...pk) / 100, from: true }
    if (s.price_cents != null) return { price: s.price_cents / 100, from: false }
    return null
  }
  const coursePath = (c: CourseRow) => `/course/${c.id}`
  const articlePath = (a: ArticleRow) => `/article/${a.id}`
  const excerpt = (a: ArticleRow, n = 160) => clip(stripMarkdown(a.content), n)

  const pages: PrPage[] = []
  const home: Crumb = { name: 'الرئيسية', path: '/' }
  const meta = (path: string) => PAGE_META[path].ar

  /** A static route whose title/description come from seo/meta. */
  function addStatic(
    path: string,
    o: {
      crumbName: string
      blocks: Block[]
      type?: string | string[]
      extraNodes?: Json[]
      webPageExtra?: Json
      priority: string
      changefreq: PrPage['changefreq']
      lastmod?: string
      fresh?: boolean
      llm?: boolean
    },
  ) {
    const m = meta(path)
    const crumbs = path === '/' ? [home] : [home, { name: o.crumbName, path }]
    const page: PrPage = {
      path,
      title: m.title,
      description: m.description,
      ogType: 'website',
      lastmod: o.lastmod ?? today,
      priority: o.priority,
      changefreq: o.changefreq,
      fresh: o.fresh ?? false,
      graph: [],
      blocks: o.blocks,
      crumbs,
      llm: o.llm ?? true,
    }
    page.graph = [webPageNode(page, o.type, o.webPageExtra), ...(crumbs.length > 1 ? [breadcrumbNode(path, crumbs)] : []), ...(o.extraNodes ?? [])]
    pages.push(page)
  }

  const serviceLinks = services.map((s) => ({ href: svcPath(s), text: s.title, note: clip(svcDesc(s), 200) }))
  const courseLinks = courses.map((c) => ({ href: coursePath(c), text: c.title, note: clip(clean(c.description), 200) }))
  const articleLinks = articles.map((a) => ({ href: articlePath(a), text: a.title, note: excerpt(a) }))
  const latestArticle = articles.map((a) => day(a.updated_at || a.created_at, today)).sort().pop()
  const contactItems: [string, string][] = [
    ['البريد الإلكتروني', SUPPORT_EMAIL],
    ...(whatsapp ? ([['واتساب', `+${whatsapp}`]] as [string, string][]) : []),
    ['المقر', 'جدة، المملكة العربية السعودية'],
    ['لغات الخدمة', 'العربية والإنجليزية'],
  ]

  // ── Home ──
  addStatic('/', {
    crumbName: 'الرئيسية',
    priority: '1.0',
    changefreq: 'weekly',
    fresh: true,
    type: ['WebPage', 'FAQPage'],
    webPageExtra: {
      about: { '@id': ORG_ID },
      mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.ar[0], acceptedAnswer: { '@type': 'Answer', text: f.ar[1] } })),
    },
    blocks: [
      { t: 'h', level: 1, text: ct('home.hero.title') },
      { t: 'p', text: ct('home.hero.subtitle') },
      { t: 'p', text: ORG_DESCRIPTION_AR },
      { t: 'h', level: 2, text: ct('home.about.title') },
      { t: 'p', text: ct('home.about.body') },
      { t: 'dl', items: [['رؤيتنا', vision], ['رسالتنا', mission], ['شعارنا', slogan]] },
      { t: 'h', level: 2, text: t('audience.title') },
      { t: 'p', text: t('audience.subtitle') },
      { t: 'h', level: 3, text: t('audience.individuals.title') },
      { t: 'p', text: t('audience.individuals.desc') },
      { t: 'ul', items: [t('audience.individuals.b1'), t('audience.individuals.b2'), t('audience.individuals.b3')] },
      { t: 'h', level: 3, text: t('audience.institutions.title'), href: '/institutions' },
      { t: 'p', text: t('audience.institutions.desc') },
      { t: 'ul', items: [t('audience.institutions.b1'), t('audience.institutions.b2'), t('audience.institutions.b3')] },
      { t: 'h', level: 2, text: ct('home.services.title'), href: '/services' },
      { t: 'links', items: serviceLinks },
      { t: 'h', level: 2, text: 'كيف نعمل: أربع خطوات من الفكرة إلى التسليم' },
      { t: 'ol', items: HOW_STEPS.map((s) => `${s.ar[0]}: ${s.ar[1]}`) },
      ...(courseLinks.length ? [{ t: 'h', level: 2, text: ct('home.courses.title'), href: '/courses' } as Block, { t: 'links', items: courseLinks } as Block] : []),
      ...(articleLinks.length
        ? [{ t: 'h', level: 2, text: ct('home.resources.title'), href: '/articles' } as Block, { t: 'links', items: articleLinks.slice(0, 6) } as Block]
        : []),
      { t: 'h', level: 2, text: 'الأسئلة الشائعة' },
      ...FAQ.flatMap((f): Block[] => [
        { t: 'h', level: 3, text: f.ar[0] },
        { t: 'p', text: f.ar[1] },
      ]),
      { t: 'h', level: 2, text: ct('home.contact.title'), href: '/contact' },
      { t: 'dl', items: contactItems },
      {
        t: 'en',
        blocks: [
          { t: 'h', level: 2, text: `${BRAND_EN} — in English` },
          { t: 'p', text: ctEn('home.hero.title') },
          { t: 'p', text: ORG_DESCRIPTION_EN },
          { t: 'p', text: ctEn('home.about.body') },
          ...FAQ.slice(0, 4).flatMap((f): Block[] => [
            { t: 'h', level: 3, text: f.en[0] },
            { t: 'p', text: f.en[1] },
          ]),
        ],
      },
    ],
  })

  // ── About ──
  addStatic('/about', {
    crumbName: 'من نحن',
    priority: '0.8',
    changefreq: 'monthly',
    type: 'AboutPage',
    webPageExtra: { about: { '@id': ORG_ID }, mainEntity: { '@id': ORG_ID } },
    extraNodes: team.map((m) => ({
      '@type': 'Person',
      name: m.name,
      ...(m.title_en || m.title_ar ? { jobTitle: m.title_en || m.title_ar } : {}),
      ...(m.bio_ar || m.bio_en ? { description: clean(m.bio_ar || m.bio_en) } : {}),
      ...(m.photo_url ? { image: m.photo_url } : {}),
      worksFor: { '@id': ORG_ID },
    })),
    blocks: [
      { t: 'h', level: 1, text: ct('home.about.title') },
      { t: 'p', text: ct('home.about.body') },
      { t: 'p', text: ORG_DESCRIPTION_AR },
      { t: 'h', level: 2, text: 'رؤيتنا' },
      { t: 'p', text: vision },
      { t: 'h', level: 2, text: 'رسالتنا' },
      { t: 'p', text: mission },
      { t: 'h', level: 2, text: 'قيمنا' },
      { t: 'p', text: 'النزاهة العلمية، والسرية، والالتزام بالمواعيد، والشفافية مع كل عميل.' },
      { t: 'p', text: `شعارنا: ${slogan}` },
      ...(team.length
        ? [
            { t: 'h', level: 2, text: 'فريق المختصين' } as Block,
            ...team.flatMap((m): Block[] => [
              { t: 'h', level: 3, text: m.name },
              ...(m.title_ar ? [{ t: 'p', text: m.title_ar } as Block] : []),
              ...paras(m.bio_ar),
            ]),
          ]
        : []),
      { t: 'h', level: 2, text: 'جهة رسمية مرخّصة' },
      {
        t: 'dl',
        items: [
          ['الكيان القانوني', 'شركة بايونيرز هيلث ريسيرتش كونسالتينج (ذات مسؤولية محدودة)'],
          ['ترخيص وزارة الاستثمار', REGISTRATION.misaLicense],
          ['الرقم الموحّد للمنشأة', REGISTRATION.unifiedNumber],
          ['المقر', 'جدة، المملكة العربية السعودية'],
        ],
      },
      { t: 'h', level: 2, text: 'كيف نعمل' },
      { t: 'ol', items: HOW_STEPS.map((s) => `${s.ar[0]}: ${s.ar[1]}`) },
      {
        t: 'en',
        blocks: [
          { t: 'h', level: 2, text: `About ${BRAND_EN}` },
          { t: 'p', text: ctEn('home.about.body') },
          { t: 'p', text: `Vision: ${resolveVision(content, 'en')}` },
          { t: 'p', text: `Mission: ${resolveMission(content, 'en')}` },
          ...team.flatMap((m): Block[] => [{ t: 'p', text: `${m.name}${m.title_en ? ` — ${m.title_en}` : ''}${m.bio_en ? `: ${clean(m.bio_en)}` : ''}` }]),
        ],
      },
    ],
  })

  // ── Services list + detail ──
  const servicesFresh = services.some((s) => isFresh(day(s.updated_at || s.created_at, '0000')))
  addStatic('/services', {
    crumbName: 'الخدمات',
    priority: '0.9',
    changefreq: 'weekly',
    fresh: servicesFresh,
    type: 'CollectionPage',
    extraNodes: [
      {
        '@type': 'ItemList',
        '@id': `${abs('/services')}#list`,
        itemListElement: services.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(svcPath(s)), name: s.title })),
      },
    ],
    blocks: [
      { t: 'h', level: 1, text: ct('home.services.title') },
      { t: 'p', text: meta('/services').description },
      ...services.flatMap((s): Block[] => {
        const d = detailsFor(content, s)
        return [
          { t: 'h', level: 2, text: s.title, href: svcPath(s) },
          { t: 'p', text: svcDesc(s) },
          ...(d && sdText(d, 'audience', true) ? [{ t: 'p', text: `لمن الخدمة: ${sdText(d, 'audience', true)}` } as Block] : []),
          ...(d ? [{ t: 'ul', items: lineList(sdText(d, 'features', true)).slice(0, 6) } as Block] : []),
        ]
      }),
      { t: 'links', items: [{ href: '/quote', text: 'اطلب عرض سعر لخدمتك' }] },
    ],
  })

  for (const s of services) {
    const d = detailsFor(content, s)
    const path = svcPath(s)
    const crumbs = [home, { name: 'الخدمات', path: '/services' }, { name: s.title, path }]
    const desc = clip(svcDesc(s) || meta('/services').description, 160)
    const price = svcPrice(s)
    const lastmod = day(s.updated_at || s.created_at, today)
    const facts: [string, string][] = []
    if (d && sdText(d, 'duration', true)) facts.push(['المدة', sdText(d, 'duration', true)])
    if (d && sdText(d, 'format', true)) facts.push(['طريقة التقديم', sdText(d, 'format', true)])
    facts.push(['التسعير', price ? `${price.from ? 'ابتداءً من ' : ''}${price.price.toLocaleString('en-US')} ريال سعودي` : t('home.services.onRequest')])
    const section = (h: string, field: Parameters<typeof sdText>[1]): Block[] => {
      const items = d ? lineList(sdText(d, field, true)) : []
      return items.length ? [{ t: 'h', level: 2, text: h }, { t: 'ul', items }] : []
    }
    const page: PrPage = {
      path,
      title: withBrand(s.title),
      description: desc,
      ogType: 'website',
      lastmod,
      priority: '0.8',
      changefreq: 'monthly',
      fresh: isFresh(lastmod) && !!(s.updated_at || s.created_at),
      graph: [],
      crumbs,
      llm: true,
      blocks: [
        { t: 'h', level: 1, text: s.title },
        ...paras((d && sdText(d, 'overview', true)) || s.description),
        ...(d && sdText(d, 'audience', true) ? [{ t: 'p', text: `لمن الخدمة: ${sdText(d, 'audience', true)}` } as Block] : []),
        { t: 'dl', items: facts },
        ...section('ما تشمله الخدمة', 'features'),
        ...section('المخرجات والتسليمات', 'deliverables'),
        ...section('التزاماتنا', 'our_commitments'),
        ...section('التزاماتك', 'client_commitments'),
        ...section('الشروط والأحكام', 'terms'),
        { t: 'links', items: [{ href: `/quote?service=${encodeURIComponent(s.slug)}`, text: 'اطلب هذه الخدمة — نرسل لك عرض سعر وخطة زمنية قبل البدء' }] },
        ...(s.title_en || s.description_en || (d && d.overview_en)
          ? [
              {
                t: 'en',
                blocks: [
                  { t: 'h', level: 2, text: s.title_en || s.title },
                  ...paras((d && d.overview_en) || s.description_en),
                  ...(d && d.features_en ? [{ t: 'ul', items: lineList(d.features_en) } as Block] : []),
                ],
              } as Block,
            ]
          : []),
      ],
    }
    page.graph = [
      webPageNode(page, 'WebPage', { mainEntity: { '@id': `${abs(path)}#service` } }),
      breadcrumbNode(path, crumbs),
      {
        '@type': 'Service',
        '@id': `${abs(path)}#service`,
        name: s.title,
        ...(s.title_en ? { alternateName: s.title_en } : {}),
        description: svcDesc(s) || desc,
        serviceType: s.title_en || s.title,
        url: abs(path),
        provider: { '@id': ORG_ID },
        areaServed: { '@type': 'Country', name: 'Saudi Arabia' },
        availableLanguage: ['ar', 'en'],
        ...(d && sdText(d, 'audience', true) ? { audience: { '@type': 'Audience', audienceType: sdText(d, 'audience', true) } } : {}),
        ...(price
          ? {
              offers: {
                '@type': 'Offer',
                url: abs(path),
                priceCurrency: 'SAR',
                ...(price.from
                  ? { priceSpecification: { '@type': 'PriceSpecification', minPrice: price.price, priceCurrency: 'SAR' } }
                  : { price: price.price.toFixed(2) }),
                seller: { '@id': ORG_ID },
              },
            }
          : {}),
      },
    ]
    pages.push(page)
  }

  // ── Courses list + detail ──
  addStatic('/courses', {
    crumbName: 'الدورات',
    priority: '0.9',
    changefreq: 'weekly',
    fresh: courses.some((c) => isFresh(day(c.updated_at || c.created_at, '0000'))),
    type: 'CollectionPage',
    extraNodes: courses.length
      ? [
          {
            '@type': 'ItemList',
            '@id': `${abs('/courses')}#list`,
            itemListElement: courses.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(coursePath(c)), name: c.title })),
          },
        ]
      : [],
    blocks: [
      { t: 'h', level: 1, text: ct('home.courses.title') },
      { t: 'p', text: meta('/courses').description },
      ...(courseLinks.length ? [{ t: 'links', items: courseLinks } as Block] : [{ t: 'p', text: t('home.courses.empty') } as Block]),
    ],
  })

  for (const c of courses) {
    const path = coursePath(c)
    const crumbs = [home, { name: 'الدورات', path: '/courses' }, { name: c.title, path }]
    const lastmod = day(c.updated_at || c.created_at, today)
    const st = statById.get(c.id)
    const ratingCount = Number(st?.rating_count ?? 0)
    const rating = Number(st?.avg_rating ?? 0)
    const showPrice = !c.code_only && !gate
    const priceText = c.price_cents === 0 ? t('course.free') : `${(c.price_cents / 100).toLocaleString('en-US')} ريال سعودي`
    const page: PrPage = {
      path,
      title: withBrand(c.title),
      description: clip(clean(c.description) || c.title, 160),
      image: c.image_url || undefined,
      ogType: 'website',
      lastmod,
      priority: '0.8',
      changefreq: 'weekly',
      fresh: isFresh(lastmod),
      graph: [],
      crumbs,
      llm: true,
      blocks: [
        { t: 'h', level: 1, text: c.title },
        ...paras(c.description),
        {
          t: 'dl',
          items: [
            ['النوع', c.kind === 'program' ? 'برنامج تدريبي' : 'دورة تدريبية'],
            ...(c.duration_label ? ([['المدة', c.duration_label]] as [string, string][]) : []),
            ...(showPrice ? ([['الرسوم', priceText]] as [string, string][]) : []),
            ...(ratingCount > 0 ? ([['التقييم', `${rating.toFixed(1)} من 5 (${ratingCount} تقييم)`]] as [string, string][]) : []),
            ['الشهادة', 'شهادة إتمام إلكترونية قابلة للتحقق عبر رمز QR'],
          ],
        },
        { t: 'links', items: [{ href: '/register', text: 'أنشئ حسابك للتسجيل في الدورة' }] },
        ...(c.title_en || c.description_en
          ? [{ t: 'en', blocks: [{ t: 'h', level: 2, text: c.title_en || c.title }, ...paras(c.description_en)] } as Block]
          : []),
      ],
    }
    page.graph = [
      webPageNode(page, 'WebPage', { mainEntity: { '@id': `${abs(path)}#course` } }),
      breadcrumbNode(path, crumbs),
      {
        '@type': 'Course',
        '@id': `${abs(path)}#course`,
        name: c.title,
        ...(c.title_en ? { alternateName: c.title_en } : {}),
        description: clean(c.description) || c.title,
        url: abs(path),
        inLanguage: 'ar',
        ...(c.image_url ? { image: c.image_url } : {}),
        provider: { '@id': ORG_ID },
        educationalCredentialAwarded: 'Certificate of completion',
        hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', inLanguage: 'ar' },
        ...(showPrice
          ? {
              offers: {
                '@type': 'Offer',
                url: abs(path),
                price: (c.price_cents / 100).toFixed(2),
                priceCurrency: 'SAR',
                category: c.price_cents > 0 ? 'Paid' : 'Free',
                availability: 'https://schema.org/InStock',
              },
            }
          : {}),
        ...(ratingCount > 0
          ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: rating.toFixed(1), ratingCount, bestRating: 5, worstRating: 1 } }
          : {}),
      },
    ]
    pages.push(page)
  }

  // ── Articles list + detail ──
  addStatic('/articles', {
    crumbName: 'المقالات',
    priority: '0.8',
    changefreq: 'weekly',
    lastmod: latestArticle ?? today,
    fresh: !!latestArticle && isFresh(latestArticle),
    type: 'CollectionPage',
    extraNodes: articles.length
      ? [
          {
            '@type': 'ItemList',
            '@id': `${abs('/articles')}#list`,
            itemListElement: articles.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(articlePath(a)), name: a.title })),
          },
        ]
      : [],
    blocks: [
      { t: 'h', level: 1, text: ct('home.resources.title') },
      { t: 'p', text: meta('/articles').description },
      ...(articleLinks.length ? [{ t: 'links', items: articleLinks } as Block] : [{ t: 'p', text: t('home.resources.empty') } as Block]),
    ],
  })

  for (const a of articles) {
    const path = articlePath(a)
    const crumbs = [home, { name: 'المقالات', path: '/articles' }, { name: clip(a.title, 60), path }]
    const published = a.created_at
    const modified = a.updated_at || a.created_at
    const lastmod = day(modified, today)
    const plain = stripMarkdown(a.content)
    const page: PrPage = {
      path,
      title: withBrand(a.title),
      description: clip(plain, 160),
      image: a.image_url || undefined,
      ogType: 'article',
      published,
      modified,
      lastmod,
      priority: '0.7',
      changefreq: 'monthly',
      fresh: isFresh(lastmod),
      graph: [],
      crumbs,
      llm: true,
      blocks: [
        { t: 'h', level: 1, text: a.title },
        { t: 'p', text: `بقلم فريق ${BRAND_AR} — نُشر في ${day(published, today)}` },
        { t: 'md', md: a.content },
        { t: 'links', items: [{ href: '/articles', text: 'مقالات أخرى في البحث العلمي' }, { href: '/services', text: 'خدماتنا البحثية' }] },
        ...(a.content_en
          ? [{ t: 'en', blocks: [{ t: 'h', level: 2, text: a.title_en || a.title }, { t: 'md', md: a.content_en }] } as Block]
          : []),
      ],
    }
    page.graph = [
      webPageNode(page, 'WebPage', { mainEntity: { '@id': `${abs(path)}#article` } }),
      breadcrumbNode(path, crumbs),
      {
        '@type': 'Article',
        '@id': `${abs(path)}#article`,
        headline: clip(a.title, 110),
        ...(a.title_en ? { alternativeHeadline: a.title_en } : {}),
        description: page.description,
        image: a.image_url || OG_IMAGE,
        datePublished: published,
        dateModified: modified,
        inLanguage: 'ar',
        wordCount: plain.split(/\s+/).filter(Boolean).length,
        isAccessibleForFree: true,
        mainEntityOfPage: { '@id': `${abs(path)}#webpage` },
        author: { '@id': ORG_ID },
        publisher: { '@id': ORG_ID },
      },
    ]
    pages.push(page)
  }

  // ── Institutions ──
  const orgPackages = resolveOrgPackages(content).filter((p) => p.active)
  addStatic('/institutions', {
    crumbName: 'للمؤسسات',
    priority: '0.8',
    changefreq: 'monthly',
    extraNodes: [
      {
        '@type': 'Service',
        '@id': `${abs('/institutions')}#service`,
        name: 'برامج تدريب واستشارات البحث العلمي للمؤسسات',
        alternateName: 'Research training & consulting programs for organizations',
        serviceType: 'Institutional research training and consulting',
        description: meta('/institutions').description,
        url: abs('/institutions'),
        provider: { '@id': ORG_ID },
        areaServed: { '@type': 'Country', name: 'Saudi Arabia' },
        audience: { '@type': 'BusinessAudience', audienceType: INST_AUDIENCES.map((x) => x.en[0]).join(', ') },
        ...(orgPackages.length
          ? {
              hasOfferCatalog: {
                '@type': 'OfferCatalog',
                name: 'باقات البرامج المؤسسية',
                itemListElement: orgPackages.map((p) => ({
                  '@type': 'Offer',
                  itemOffered: { '@type': 'Service', name: pkgText(p, 'name', true), description: clean(pkgText(p, 'description', true)) || undefined },
                  ...(p.price_from && !gate ? { priceSpecification: { '@type': 'PriceSpecification', minPrice: p.price_from, priceCurrency: 'SAR' } } : {}),
                })),
              },
            }
          : {}),
      },
    ],
    blocks: [
      { t: 'h', level: 1, text: 'نطوّر القدرات البحثية لفرقكم الصحية' },
      { t: 'p', text: meta('/institutions').description },
      { t: 'h', level: 2, text: 'مع من نعمل' },
      ...INST_AUDIENCES.flatMap((x): Block[] => [{ t: 'h', level: 3, text: x.ar[0] }, { t: 'p', text: x.ar[1] }]),
      { t: 'h', level: 2, text: 'ماذا نقدّم للجهات' },
      ...INST_OFFERINGS.flatMap((x): Block[] => [{ t: 'h', level: 3, text: x.ar[0] }, { t: 'p', text: x.ar[1] }]),
      ...(orgPackages.length
        ? [
            { t: 'h', level: 2, text: 'باقات البرامج المؤسسية' } as Block,
            ...orgPackages.flatMap((p): Block[] => {
              const facts: [string, string][] = []
              if (pkgText(p, 'duration', true)) facts.push(['المدة', pkgText(p, 'duration', true)])
              if (pkgText(p, 'format', true)) facts.push(['طريقة التقديم', pkgText(p, 'format', true)])
              if (pkgText(p, 'capacity', true)) facts.push(['عدد المتدربين', pkgText(p, 'capacity', true)])
              return [
                { t: 'h', level: 3, text: pkgText(p, 'name', true) },
                ...(pkgText(p, 'audience', true) ? [{ t: 'p', text: pkgText(p, 'audience', true) } as Block] : []),
                ...paras(pkgText(p, 'description', true)),
                { t: 'dl', items: facts },
                { t: 'ul', items: featureLines(pkgText(p, 'features', true)) },
              ]
            }),
          ]
        : []),
      { t: 'h', level: 2, text: 'برامج البحث الطبي للقطاع الصحي' },
      { t: 'ul', items: INST_HEALTH_TOPICS.ar },
      ...INST_HEALTH_NOTES.flatMap((x): Block[] => [{ t: 'h', level: 3, text: x.ar[0] }, { t: 'p', text: x.ar[1] }]),
      { t: 'h', level: 2, text: 'كيف نعمل معكم' },
      { t: 'ol', items: INST_STEPS.map((x) => `${x.ar[0]}: ${x.ar[1]}`) },
      { t: 'h', level: 2, text: 'بيانات الجهة الرسمية' },
      {
        t: 'dl',
        items: [
          ['الكيان القانوني', 'شركة بايونيرز هيلث ريسيرتش كونسالتينج (ذات مسؤولية محدودة)'],
          ['الرقم الموحّد للمنشأة', REGISTRATION.unifiedNumber],
          ['ترخيص وزارة الاستثمار', REGISTRATION.misaLicense],
          ['الرقم الضريبي', REGISTRATION.taxNumber],
          ['العنوان الوطني', `${REGISTRATION.nationalAddress} — جدة`],
        ],
      },
      { t: 'links', items: [{ href: '/quote?for=institution', text: 'اطلب عرض سعر لجهتك' }, { href: '/register-institution', text: 'سجّل جهتك في المنصة' }] },
      {
        t: 'en',
        blocks: [
          { t: 'h', level: 2, text: 'Research programs for organizations' },
          { t: 'p', text: PAGE_META['/institutions'].en.description },
          { t: 'ul', items: [...INST_OFFERINGS.map((x) => `${x.en[0]}: ${x.en[1]}`), ...INST_HEALTH_TOPICS.en] },
        ],
      },
    ],
  })

  // ── CPD ──
  addStatic('/cpd', {
    crumbName: 'التعليم المستمر',
    priority: '0.7',
    changefreq: 'monthly',
    blocks: [
      { t: 'h', level: 1, text: 'التعليم الطبي المستمر (CPD)' },
      { t: 'p', text: meta('/cpd').description },
      { t: 'dl', items: [['رؤيتنا', vision], ['رسالتنا', mission], ['شعارنا', slogan]] },
      {
        t: 'ul',
        items: [
          'الفئة المستهدفة',
          'الهدف التعليمي للمنصة وتجربة التعلم',
          'استراتيجيات تقييم التعلم ومخرجاته',
          'الهيكل التنظيمي لإدارة التعليم المستمر',
          'اللجنة العلمية',
          'كيف نخطط كل نشاط: تقييم الاحتياج، أهداف SMART، أساليب التعلم، الإفصاح، مراجعة المحتوى، التقييم والتحسين',
          'الحضور والتقييم والشهادات',
        ],
      },
      {
        t: 'links',
        items: [
          { href: '/disclosure-policy', text: CPD_POLICY.ar.title },
          { href: '/cpd/forms', text: 'نماذج التقييم والإفصاح والحضور' },
          { href: '/cpd/guide', text: 'دليل المستخدم حسب الدور' },
        ],
      },
    ],
  })
  addStatic('/cpd/forms', {
    crumbName: 'نماذج التعليم المستمر',
    priority: '0.3',
    changefreq: 'yearly',
    llm: false,
    blocks: [
      { t: 'h', level: 1, text: 'نماذج التقييم والإفصاح والحضور' },
      { t: 'p', text: meta('/cpd/forms').description },
      { t: 'links', items: [{ href: '/cpd', text: 'التعليم الطبي المستمر (CPD)' }] },
    ],
  })
  addStatic('/cpd/guide', {
    crumbName: 'دليل المستخدم',
    priority: '0.3',
    changefreq: 'yearly',
    llm: false,
    blocks: [
      { t: 'h', level: 1, text: 'دليل المستخدم حسب الدور' },
      { t: 'p', text: meta('/cpd/guide').description },
      { t: 'links', items: [{ href: '/cpd', text: 'التعليم الطبي المستمر (CPD)' }] },
    ],
  })

  // ── Contact & simple entry pages ──
  addStatic('/contact', {
    crumbName: 'تواصل معنا',
    priority: '0.6',
    changefreq: 'monthly',
    type: 'ContactPage',
    webPageExtra: { about: { '@id': ORG_ID } },
    blocks: [
      { t: 'h', level: 1, text: ct('home.contact.title') },
      { t: 'p', text: meta('/contact').description },
      { t: 'dl', items: contactItems },
      { t: 'links', items: [{ href: '/quote', text: 'اطلب عرض سعر' }, { href: '/institutions', text: 'برامج المؤسسات' }] },
    ],
  })
  const simple: [string, string, string, string, PrPage['changefreq']][] = [
    ['/quote', 'اطلب عرض سعر', 'اطلب عرض سعر لخدمتك البحثية', '0.7', 'monthly'],
    ['/book', 'احجز موعدًا', 'احجز موعد استشارة', '0.7', 'monthly'],
    ['/verify', 'التحقق من الشهادات', 'التحقق من شهادة', '0.5', 'yearly'],
    ['/register', 'إنشاء حساب', 'إنشاء حساب', '0.6', 'yearly'],
    ['/login', 'تسجيل الدخول', 'تسجيل الدخول', '0.4', 'yearly'],
    ['/teacher-apply', 'انضم إلينا مدرّبًا', 'طلب انضمام كمدرّب أو مستشار', '0.5', 'yearly'],
    ['/register-institution', 'تسجيل جهة', 'تسجيل جهة أو مؤسسة', '0.5', 'yearly'],
  ]
  for (const [path, crumbName, h1, priority, changefreq] of simple) {
    addStatic(path, {
      crumbName,
      priority,
      changefreq,
      llm: false,
      blocks: [
        { t: 'h', level: 1, text: h1 },
        { t: 'p', text: meta(path).description },
        { t: 'links', items: [{ href: '/services', text: 'الخدمات البحثية' }, { href: '/courses', text: 'الدورات والبرامج' }, { href: '/contact', text: 'تواصل معنا' }] },
      ],
    })
  }

  // ── Legal documents (full text) ──
  const legal: [string, Doc, string][] = [
    ['/terms', TERMS.ar, TERMS_VERSION],
    ['/privacy', PRIVACY.ar, TERMS_VERSION],
    ['/refund', REFUND.ar, TERMS_VERSION],
    ['/disclosure-policy', CPD_POLICY.ar, CPD_POLICY_VERSION],
    ['/consultant-agreement', CONSULTANT_AGREEMENT.ar, CONSULTANT_AGREEMENT_VERSION],
  ]
  for (const [path, doc, version] of legal) {
    addStatic(path, {
      crumbName: doc.title,
      priority: '0.3',
      changefreq: 'yearly',
      lastmod: version,
      fresh: isFresh(version),
      llm: path === '/refund' || path === '/privacy' || path === '/terms',
      blocks: [
        { t: 'h', level: 1, text: doc.title },
        { t: 'p', text: `الإصدار ${version}` },
        { t: 'p', text: doc.intro },
        ...doc.sections.flatMap((s, i): Block[] => [{ t: 'h', level: 2, text: `${i + 1}. ${s.h}` }, ...s.p.map((x) => ({ t: 'p', text: x }) as Block)]),
      ],
    })
  }

  // ── Site-wide graph ──
  const siteGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode({
        whatsapp,
        sameAs,
        slogan,
        services: services.map((s) => ({ name: s.title, url: abs(svcPath(s)), description: clip(svcDesc(s), 200) })),
        team: team.map((m) => ({ name: m.name, jobTitle: m.title_en || m.title_ar || undefined })),
      }),
      websiteNode(),
    ],
  }

  // ── llms.txt (https://llmstxt.org) ──
  const pageByPath = new Map(pages.map((p) => [p.path, p]))
  const linkLine = (path: string, label?: string) => {
    const p = pageByPath.get(path)
    return p ? `- [${label ?? p.title.split(' | ')[0]}](${abs(path === '/' ? '/' : path)}): ${p.description}` : ''
  }
  const facts = [
    `- الاسم: ${BRAND_AR} — ${BRAND_EN}`,
    `- الكيان القانوني: ${LEGAL_NAME} (LLC) — شركة سعودية ذات مسؤولية محدودة`,
    `- المقر: جدة، المملكة العربية السعودية`,
    `- ترخيص وزارة الاستثمار: ${REGISTRATION.misaLicense} — الرقم الموحّد للمنشأة: ${REGISTRATION.unifiedNumber}`,
    `- مجال العمل: التدريب والإشراف والاستشارات في البحث العلمي والصحي (خطة البحث، المنهجية، التحليل الإحصائي SPSS/R، الكتابة العلمية والنشر، التعليم الطبي المستمر)`,
    `- الفئات المستفيدة: الأفراد (طلاب البكالوريوس والدراسات العليا والباحثون) والمؤسسات (المستشفيات ومراكز الأبحاث والجامعات ومراكز التدريب والجهات الحكومية)`,
    `- لغات الخدمة: العربية والإنجليزية — تُقدَّم الخدمات عبر المنصة الإلكترونية لأي مكان`,
    `- الرؤية: ${vision}`,
    `- الرسالة: ${mission}`,
    `- الموقع: ${SITE_URL} — البريد: ${SUPPORT_EMAIL}${whatsapp ? ` — واتساب: +${whatsapp}` : ''}`,
    ...(sameAs.length ? [`- الحسابات الرسمية: ${sameAs.join(' ، ')}`] : []),
    ...team.map((m) => `- ${m.name}${m.title_ar ? ` — ${m.title_ar}` : ''}${m.title_en ? ` (${m.title_en})` : ''}`),
  ]
  const llmsTxt = [
    `# ${BRAND_AR} (${BRAND_EN})`,
    '',
    `> ${ORG_DESCRIPTION_AR}`,
    '>',
    `> ${ORG_DESCRIPTION_EN}`,
    '',
    'Also known as: Pioneers Health Research, Pioneers Research, بايونيرز للأبحاث الصحية, الرواد الاستشارية للبحوث الصحية.',
    '',
    '## حقائق أساسية | Key facts',
    '',
    ...facts,
    '',
    '## الخدمات البحثية | Research services',
    '',
    ...services.map((s) => `- [${s.title}${s.title_en ? ` — ${s.title_en}` : ''}](${abs(svcPath(s))}): ${clip(svcDesc(s), 240)}`),
    linkLine('/services', 'كل الخدمات'),
    linkLine('/quote', 'اطلب عرض سعر'),
    '',
    '## الدورات والبرامج | Courses & programs',
    '',
    ...courses.map((c) => `- [${c.title}](${abs(coursePath(c))}): ${clip(clean(c.description), 200)}`),
    linkLine('/courses', 'كل الدورات'),
    '',
    '## للمؤسسات | For organizations',
    '',
    linkLine('/institutions'),
    linkLine('/cpd'),
    '',
    '## المقالات | Articles',
    '',
    ...articles.map((a) => `- [${a.title}](${abs(articlePath(a))}): ${excerpt(a, 200)}`),
    '',
    '## الأسئلة الشائعة | FAQ',
    '',
    ...FAQ.flatMap((f) => [`- ${f.ar[0]} ${f.ar[1]}`, `- ${f.en[0]} ${f.en[1]}`]),
    '',
    '## عن الشركة | Company',
    '',
    linkLine('/about'),
    linkLine('/contact'),
    linkLine('/verify'),
    '',
    '## السياسات | Policies',
    '',
    linkLine('/terms'),
    linkLine('/privacy'),
    linkLine('/refund'),
    linkLine('/disclosure-policy'),
    '',
    '## Optional',
    '',
    `- [llms-full.txt](${SITE_URL}/llms-full.txt): النص الكامل لصفحات الموقع والمقالات والسياسات في ملف واحد`,
    `- [sitemap.xml](${SITE_URL}/sitemap.xml): كل روابط الموقع`,
    '',
  ]
    .filter((l, i, arr) => !(l === '' && arr[i - 1] === ''))
    .join('\n')

  const llmsFullTxt = [
    `# ${BRAND_AR} (${BRAND_EN}) — النص الكامل`,
    '',
    `> ${ORG_DESCRIPTION_AR}`,
    '>',
    `> ${ORG_DESCRIPTION_EN}`,
    '',
    `المصدر: ${SITE_URL} — آخر تحديث: ${today}`,
    '',
    '## حقائق أساسية | Key facts',
    '',
    ...facts,
    '',
    ...pages
      .filter((p) => p.llm)
      .flatMap((p) => ['---', '', `## ${p.title.split(' | ')[0]}`, '', `URL: ${abs(p.path === '/' ? '/' : p.path)}`, '', blocksToMd(p.blocks), '']),
  ].join('\n')

  // ── sitemap.xml ──
  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...pages.map((p) =>
      [
        '  <url>',
        `    <loc>${esc(abs(p.path === '/' ? '/' : p.path))}</loc>`,
        `    <lastmod>${p.lastmod}</lastmod>`,
        `    <changefreq>${p.changefreq}</changefreq>`,
        `    <priority>${p.priority}</priority>`,
        ...(p.image ? [`    <image:image><image:loc>${esc(p.image)}</image:loc></image:image>`] : []),
        '  </url>',
      ].join('\n'),
    ),
    '</urlset>',
    '',
  ].join('\n')

  return { pages, siteGraph, xHandle, whatsapp, llmsTxt, llmsFullTxt, sitemapXml }
}
