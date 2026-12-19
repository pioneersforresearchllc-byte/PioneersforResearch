import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'
import type { translations } from '@/lib/translations'

export type ContentKey = keyof typeof translations
export type ContentMap = Record<string, { ar: string | null; en: string | null }>

// The homepage strings the owner is allowed to edit, grouped for the editor
// UI. Every `key` must exist in `translations` (that's the fallback text), and
// `groupKey`/`labelKey` are translation keys for the editor's own bilingual UI.
export const EDITABLE_CONTENT: { groupKey: ContentKey; keys: { key: ContentKey; labelKey: ContentKey }[] }[] = [
  {
    groupKey: 'cms.group.hero',
    keys: [
      { key: 'home.hero.title', labelKey: 'cms.lbl.heroTitle' },
      { key: 'home.hero.subtitle', labelKey: 'cms.lbl.heroSubtitle' },
      { key: 'home.hero.createAccount', labelKey: 'cms.lbl.heroCreateAccount' },
      { key: 'home.hero.browsePrograms', labelKey: 'cms.lbl.heroBrowse' },
    ],
  },
  {
    groupKey: 'cms.group.stats',
    keys: [
      { key: 'home.stats.programs', labelKey: 'cms.lbl.statsPrograms' },
      { key: 'home.stats.stages', labelKey: 'cms.lbl.statsStages' },
      { key: 'home.stats.oneToOne', labelKey: 'cms.lbl.statsOneToOne' },
      { key: 'home.stats.certificate', labelKey: 'cms.lbl.statsCertificate' },
    ],
  },
  {
    groupKey: 'cms.group.proof',
    keys: [
      { key: 'home.proof.students', labelKey: 'cms.lbl.proofStudents' },
      { key: 'home.proof.projects', labelKey: 'cms.lbl.proofProjects' },
      { key: 'home.proof.specialties', labelKey: 'cms.lbl.proofSpecialties' },
      { key: 'home.proof.satisfaction', labelKey: 'cms.lbl.proofSatisfaction' },
      { key: 'home.consult.bookingUrl', labelKey: 'cms.lbl.bookingUrl' },
    ],
  },
  {
    groupKey: 'cms.group.about',
    keys: [
      { key: 'home.about.eyebrow', labelKey: 'cms.lbl.aboutEyebrow' },
      { key: 'home.about.title', labelKey: 'cms.lbl.aboutTitle' },
      { key: 'home.about.body', labelKey: 'cms.lbl.aboutBody' },
      { key: 'home.about.teamTitle', labelKey: 'cms.lbl.aboutTeamTitle' },
    ],
  },
  {
    groupKey: 'cms.group.sections',
    keys: [
      { key: 'home.courses.eyebrow', labelKey: 'cms.lbl.coursesEyebrow' },
      { key: 'home.courses.title', labelKey: 'cms.lbl.coursesTitle' },
      { key: 'home.services.title', labelKey: 'cms.lbl.servicesTitle' },
      { key: 'home.resources.eyebrow', labelKey: 'cms.lbl.resourcesEyebrow' },
      { key: 'home.resources.title', labelKey: 'cms.lbl.resourcesTitle' },
      { key: 'home.contact.eyebrow', labelKey: 'cms.lbl.contactEyebrow' },
      { key: 'home.contact.title', labelKey: 'cms.lbl.contactTitle' },
    ],
  },
]

export async function fetchSiteContent(): Promise<ContentMap> {
  const { data, error } = await supabase.from('site_content').select('key, value_ar, value_en')
  if (error) return {}
  const map: ContentMap = {}
  for (const row of data ?? []) map[row.key] = { ar: row.value_ar, en: row.value_en }
  return map
}

export async function saveSiteContent(key: string, valueAr: string, valueEn: string) {
  const { error } = await supabase
    .from('site_content')
    .upsert({ key, value_ar: valueAr || null, value_en: valueEn || null, updated_at: new Date().toISOString() })
  if (error) throw error
}

// ── Social account links (footer) ─────────────────────────────────────────
// Stored in site_content under these keys so the owner can edit or hide each
// one from the admin panel. Defaults are used until a row exists; once the
// owner saves a row, that value wins — and an empty value hides the icon.
export const SOCIAL_KEYS = ['social.instagram', 'social.x', 'social.discord'] as const
export type SocialKey = (typeof SOCIAL_KEYS)[number]

export const DEFAULT_SOCIAL: Record<SocialKey, string> = {
  'social.instagram': 'https://www.instagram.com/pioneers.health.research/?hl=en',
  'social.x': 'https://x.com/Pioneers_hr',
  'social.discord': 'https://discord.gg/tVspUg5GfR',
}

/**
 * Resolves a social link: if the owner has saved a row (even an empty one, to
 * hide it) that wins; otherwise the built-in default URL is used.
 */
export function resolveSocialLink(content: ContentMap | undefined, key: SocialKey): string {
  const entry = content?.[key]
  if (entry === undefined) return DEFAULT_SOCIAL[key]
  return entry.en ?? ''
}

// ── WhatsApp contact (floating button) ─────────────────────────────────────
// The owner-editable WhatsApp number, stored in site_content under this key.
// Kept as bare international digits (no '+', spaces or dashes) so it drops
// straight into a wa.me link. No default: the floating button stays hidden
// until the owner sets a number from the admin panel.
export const WHATSAPP_KEY = 'contact.whatsapp'

/** Bare international digits for wa.me (e.g. 9665XXXXXXXX): wa.me rejects the
 * '00' prefix, and a local Saudi 05XXXXXXXX needs the 966 country code. */
export function normalizeWhatsapp(raw: string): string {
  let digits = (raw || '').replace(/\D/g, '').replace(/^00/, '')
  if (/^05\d{8}$/.test(digits)) digits = '966' + digits.slice(1)
  return digits
}

/** The saved WhatsApp number as bare digits, or '' when unset/blank. */
export function resolveWhatsapp(content: ContentMap | undefined): string {
  return normalizeWhatsapp(content?.[WHATSAPP_KEY]?.en ?? '')
}

// ── Pricing gate ───────────────────────────────────────────────────────────
// When on, prices are hidden from logged-out visitors (they see a "sign in to
// view the price" prompt instead), nudging them to register. Owner-toggled,
// stored in site_content so it needs no migration.
export const PRICING_GATE_KEY = 'pricing.gate'

export function pricingGateOn(content: ContentMap | undefined): boolean {
  return (content?.[PRICING_GATE_KEY]?.en ?? '') === '1'
}

// ── Card payments (Paylink) ────────────────────────────────────────────────
// Owner-toggled. Off until the Paylink live keys are set in Supabase, so no
// card button shows before the gateway can take payments.
export const CARD_PAYMENTS_KEY = 'payments.card'

export function cardPaymentsOn(content: ContentMap | undefined): boolean {
  return (content?.[CARD_PAYMENTS_KEY]?.en ?? '') === '1'
}

/**
 * Returns a resolver that prefers the owner's edited copy for a key and
 * falls back to the built-in translation. Use it exactly like `t()` for the
 * editable homepage strings.
 */
export function useContentText() {
  const { t, lang } = useLanguage()
  const { data } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  return (key: ContentKey) => {
    const override = data?.[key]?.[lang]
    return override && override.trim() ? override : t(key)
  }
}
