import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import { fetchSiteContent } from '@/lib/content'
import { detailsFor, sdText } from '@/lib/serviceDetails'
import { listServices } from '@/lib/services'
import { useCourses, type CourseCard } from '@/pages/marketing/MarketingHome'
import { Icon, type IconName } from '@/components/ui/Icon'

export function Chevron() {
  const { lang } = useLanguage()
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-faint">
      <path d={lang === 'ar' ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'} />
    </svg>
  )
}

export function SectionHead({ title, to }: { title: string; to?: string }) {
  const { lang } = useLanguage()
  return (
    <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
      <h2 className="font-heading text-navy">{title}</h2>
      {to && (
        <Link to={to} className="flex min-h-11 items-center px-1 text-[14px] font-semibold text-accent no-underline">
          {lang === 'ar' ? 'عرض الكل' : 'See all'}
        </Link>
      )}
    </div>
  )
}

function Notice({ children }: { children: ReactNode }) {
  return <div className="app-card px-5 py-8 text-center text-[15px] leading-7 text-muted">{children}</div>
}

const Placeholders = () => (
  <div className="flex flex-col gap-3" aria-busy="true">
    {[0, 1, 2].map((k) => (
      <div key={k} className="app-card h-24 animate-pulse" />
    ))}
  </div>
)

function Failed({ retry }: { retry: () => void }) {
  const { lang } = useLanguage()
  return (
    <Notice>
      {lang === 'ar' ? 'تعذّر التحميل، تحقق من اتصالك.' : 'Couldn’t load. Check your connection.'}
      <button type="button" onClick={retry} className="mx-auto mt-2 block min-h-11 px-4 font-semibold text-accent">
        {lang === 'ar' ? 'إعادة المحاولة' : 'Try again'}
      </button>
    </Notice>
  )
}

const SERVICE_ICONS: IconName[] = ['edit', 'chart', 'file', 'steps', 'flask', 'target']

export function ServiceRows({ limit }: { limit?: number }) {
  const { lang, t } = useLanguage()
  const ar = lang === 'ar'
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['marketing-services'], queryFn: listServices })
  const { data: content } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  if (isPending) return <Placeholders />
  if (isError) return <Failed retry={() => void refetch()} />
  if (!data.length) return <Notice>{t('home.services.empty')}</Notice>
  return (
    <ul className="flex flex-col gap-3">
      {data.slice(0, limit).map((s, i) => {
        const d = detailsFor(content, s)
        const about = (d && sdText(d, 'audience', ar)) || (ar ? s.description : s.description_en || s.description)
        const duration = d ? sdText(d, 'duration', ar) : ''
        return (
          <li key={s.id}>
            <Link to={`/service/${s.slug}`} className="app-card flex items-center gap-3.5 p-4 no-underline">
              <span className="app-tile"><Icon name={SERVICE_ICONS[i % SERVICE_ICONS.length]} size={22} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold leading-6 text-navy">{ar ? s.title : s.title_en || s.title}</span>
                {about && <span className="mt-0.5 line-clamp-2 text-[13.5px] leading-6 text-muted">{about}</span>}
                {duration && (
                  <span className="mt-1.5 flex items-center gap-1.5 text-[13px] text-accent"><Icon name="clock" /> {duration}</span>
                )}
              </span>
              <Chevron />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function CourseRow({ c }: { c: CourseCard }) {
  const { lang, t } = useLanguage()
  const ar = lang === 'ar'
  const about = ar ? c.description : c.description_en || c.description
  return (
    <Link to={`/course/${c.id}`} className="app-card block overflow-hidden no-underline">
      {c.image_url && <img src={c.image_url} alt="" loading="lazy" className="aspect-[2.1] w-full object-cover" />}
      <span className="flex items-center gap-3.5 p-4">
        {!c.image_url && <span className="app-tile"><Icon name={c.kind === 'program' ? 'graduation' : 'book'} size={22} /></span>}
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold leading-6 text-navy">{ar ? c.title : c.title_en || c.title}</span>
          {about && <span className="mt-0.5 line-clamp-2 text-[13.5px] leading-6 text-muted">{about}</span>}
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-accent">
            {c.duration_label && <span className="flex items-center gap-1.5"><Icon name="clock" /> {c.duration_label}</span>}
            {/* No price for paid courses: see PAYMENTS_HERE in lib/platform. */}
            {c.code_only ? <span>{t('course.codeOnlyBadge')}</span> : c.price_cents === 0 && <span className="font-bold">{t('course.free')}</span>}
            {c.rating_count > 0 && <span className="flex items-center gap-1"><Icon name="star" /> {c.avg_rating.toFixed(1)}</span>}
          </span>
        </span>
        <Chevron />
      </span>
    </Link>
  )
}

export function CourseRows({ kind, limit, open }: { kind: CourseCard['kind']; limit?: number; open?: boolean }) {
  const { t } = useLanguage()
  const { data, isPending, isError, refetch } = useCourses()
  if (isPending) return <Placeholders />
  if (isError) return <Failed retry={() => void refetch()} />
  // `open`: leave out the partner-cohort courses that need a code.
  const list = data.filter((c) => c.kind === kind && !(open && c.code_only))
  if (!list.length) return <Notice>{t('home.courses.empty')}</Notice>
  return (
    <ul className="flex flex-col gap-3">
      {list.slice(0, limit).map((c) => (
        <li key={c.id}><CourseRow c={c} /></li>
      ))}
    </ul>
  )
}
