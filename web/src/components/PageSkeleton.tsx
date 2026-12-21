import { useLanguage } from '@/lib/i18n'

/** Shimmering outline of a page, shown where a page is still loading. */
export function PageSkeleton() {
  const { lang } = useLanguage()
  return (
    <div className="page-skel mx-auto w-full max-w-6xl px-4 py-12 md:px-10" role="status" aria-label={lang === 'en' ? 'Loading' : 'جارٍ التحميل'}>
      <div className="sk h-9 w-2/5 rounded-xl" />
      <div className="sk mt-6 h-3.5 w-4/5 rounded-full" />
      <div className="sk mt-3 h-3.5 w-3/5 rounded-full" />
      <div className="sk mt-9 h-52 w-full rounded-3xl md:h-64" />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sk h-32 rounded-2xl" />
        <div className="sk h-32 rounded-2xl" />
      </div>
    </div>
  )
}
