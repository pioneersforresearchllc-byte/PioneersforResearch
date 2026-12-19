import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import { useContentText } from '@/lib/content'
import { articleStatus, listAllArticles } from '@/lib/articles'
import { useStaticPageMeta } from '@/lib/useDocumentMeta'
import { PageHero } from '@/components/PageHero'
import { Reveal } from '@/components/Reveal'
import { stripMarkdown } from '@/components/Markdown'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

/** Public index of every published article (the homepage shows only the
 *  latest three). Gives each article a crawlable link from a stable page. */
export function ArticlesPage() {
  const { t, lang } = useLanguage()
  const ar = lang === 'ar'
  const ct = useContentText()
  useStaticPageMeta('/articles')
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['public-articles'], queryFn: listAllArticles })
  // Authors signed in may also see their own drafts here; only published ones are listed.
  const articles = (data ?? []).filter((a) => articleStatus(a) === 'published')
  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString(ar ? 'ar-SA-u-ca-gregory' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
  const team = ar ? 'فريق الرواد الاستشارية للتدريب والأبحاث' : 'Pioneers Consulting for Training and Research team'

  return (
    <div>
      <PageHero
        eyebrow={ct('home.resources.eyebrow')}
        title={ct('home.resources.title')}
        subtitle={
          ar
            ? 'مقالات عملية في منهجية البحث العلمي والتحليل الإحصائي والكتابة العلمية والنشر، يكتبها مختصون في الرواد.'
            : 'Practical articles on research methodology, statistical analysis, scientific writing and publishing, by our specialists.'
        }
      />
      <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
        {articles.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <Reveal
                key={a.id}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-white transition-colors duration-200 hover:border-navy"
              >
                {a.image_url ? (
                  <img src={a.image_url} className="block aspect-[1.8] w-full object-cover" alt="" loading="lazy" />
                ) : (
                  <div className="flex aspect-[1.8] w-full items-center justify-center bg-navy">
                    <Icon name="book" size={36} stroke={1.5} className="text-white/75" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="mb-2 text-[12.5px] font-semibold text-accent">
                    {t('home.byAuthor', { name: a.authorName || team })} · <time dateTime={a.created_at}>{fmtDate(a.created_at)}</time>
                  </div>
                  <h2 className="mb-2.5 text-[17px] font-bold leading-[1.6] text-navy">
                    <Link to={`/article/${a.id}`} className="text-navy no-underline">
                      {ar ? a.title : a.title_en || a.title}
                    </Link>
                  </h2>
                  <p className="mb-5 flex-1 text-[14px] leading-[1.9] text-muted">
                    {stripMarkdown(ar ? a.content : a.content_en || a.content).slice(0, 180)}…
                  </p>
                  <Link to={`/article/${a.id}`} className={buttonClasses('outline', 'sm', 'self-start')}>
                    {t('home.resources.readArticle')}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        ) : isPending ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((k) => (
              <div key={k} className="h-80 animate-pulse rounded-xl border border-border bg-bg-soft" />
            ))}
          </div>
        ) : isError ? (
          <div className="text-center text-[14.5px] text-muted">
            {ar ? 'تعذّر تحميل المقالات، تحقق من اتصالك.' : 'Couldn’t load articles. Check your connection.'}{' '}
            <button type="button" onClick={() => void refetch()} className="font-semibold text-navy underline">
              {ar ? 'إعادة المحاولة' : 'Try again'}
            </button>
          </div>
        ) : (
          <div className="text-center text-[14.5px] text-faint">{t('home.resources.empty')}</div>
        )}
      </div>
    </div>
  )
}
