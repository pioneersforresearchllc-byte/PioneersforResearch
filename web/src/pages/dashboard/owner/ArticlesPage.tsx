import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n'
import { articleStatus, deleteArticle, listAllArticles, reviewArticle, type ArticleListItem, type ArticleStatus } from '@/lib/articles'
import { LoadingState } from '@/components/LoadingState'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

/** Owner moderation view: trainer articles wait here for approval before
 * they reach the public site (migration 0095), and any article can be
 * unpublished or deleted. RLS lets a verified owner see and change them all. */
export function OwnerArticlesPage() {
  const { t, lang } = useLanguage()
  const qc = useQueryClient()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [filter, setFilter] = useState<ArticleStatus | 'all'>('all')
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const ar = lang === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)

  const { data: articles, isLoading } = useQuery({ queryKey: ['owner-articles'], queryFn: listAllArticles })

  const del = useMutation({
    mutationFn: (id: string) => deleteArticle(id),
    onSuccess: () => {
      setConfirmId(null)
      void qc.invalidateQueries({ queryKey: ['owner-articles'] })
    },
  })

  const review = useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: 'published' | 'rejected'; note: string | null }) => reviewArticle(id, status, note),
    onSuccess: () => {
      setRejectId(null)
      setNote('')
      void qc.invalidateQueries({ queryKey: ['owner-articles'] })
      void qc.invalidateQueries({ queryKey: ['owner-attention'] })
    },
  })

  const all = articles ?? []
  const pendingCount = all.filter((a) => articleStatus(a) === 'pending').length
  const items = filter === 'all' ? all : all.filter((a) => articleStatus(a) === filter)
  const STATUS: Record<ArticleStatus, { label: string; cls: string }> = {
    pending: { label: tx('بانتظار المراجعة', 'Awaiting review'), cls: 'bg-gold/15 text-accent' },
    published: { label: tx('منشور', 'Published'), cls: 'bg-success/10 text-success' },
    rejected: { label: tx('مرفوض', 'Rejected'), cls: 'bg-error/10 text-error' },
  }
  const TABS: { key: ArticleStatus | 'all'; label: string }[] = [
    { key: 'all', label: tx('الكل', 'All') },
    { key: 'pending', label: tx(`بانتظار المراجعة (${pendingCount})`, `Awaiting review (${pendingCount})`) },
    { key: 'published', label: tx('منشورة', 'Published') },
    { key: 'rejected', label: tx('مرفوضة', 'Rejected') },
  ]
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div>
      <div className="mb-1.5 font-heading text-xl font-bold text-navy">{t('adminArticles.title')}</div>
      <div className="mb-5 text-[13.5px] text-muted">{t('adminArticles.subtitle')}</div>

      <div data-seg="" className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            aria-pressed={filter === tab.key}
            className={`rounded-md px-3 py-1.5 text-[12.5px] font-semibold ${
              filter === tab.key ? 'bg-navy text-white' : 'border border-border bg-white text-navy hover:border-navy'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading && <LoadingState />}
      {articles && items.length === 0 && <EmptyState title={t('adminArticles.empty')} />}

      <div className="flex flex-col gap-3">
        {items.map((a: ArticleListItem) => (
          <div key={a.id} className="rounded-xl border border-border bg-white p-4 elev-1">
          <div className="flex flex-wrap items-center gap-4">
            {a.image_url ? (
              <img src={a.image_url} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" />
            ) : (
              <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg bg-bg-soft text-faint"><Icon name="file" size={24} /></div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-[15px] font-semibold text-navy">{lang === 'en' ? a.title_en || a.title : a.title}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS[articleStatus(a)].cls}`}>{STATUS[articleStatus(a)].label}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[12.5px] text-muted">
                <span>{t('adminArticles.by')}: {a.authorName || '—'}</span>
                <span>· {fmtDate(a.created_at)}</span>
                <span className="inline-flex items-center gap-1">· <Icon name="heart" size={12} /> {a.likes_count}</span>
                <span className="inline-flex items-center gap-1">· <Icon name="message" size={12} /> {a.commentsCount}</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link to={`/article/${a.id}`} target="_blank" className="rounded-md border border-border px-3 py-1.5 text-[12.5px] text-navy no-underline hover:border-navy">
                {t('adminArticles.view')}
              </Link>
              {a.status !== undefined && articleStatus(a) !== 'published' && (
                <Button size="sm" loading={review.isPending && review.variables?.id === a.id && review.variables.status === 'published'} onClick={() => review.mutate({ id: a.id, status: 'published', note: null })}>
                  {tx('اعتماد ونشر', 'Approve and publish')}
                </Button>
              )}
              {a.status !== undefined && articleStatus(a) !== 'rejected' && rejectId !== a.id && (
                <Button variant="outline" size="sm" onClick={() => { setRejectId(a.id); setNote('') }}>
                  {articleStatus(a) === 'published' ? tx('إلغاء النشر', 'Unpublish') : tx('رفض', 'Reject')}
                </Button>
              )}
              {confirmId === a.id ? (
                <>
                  <Button variant="danger" size="sm" loading={del.isPending} onClick={() => del.mutate(a.id)}>
                    {t('adminArticles.confirmDelete')}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmId(null)}>
                    {t('adminServices.cancel')}
                  </Button>
                </>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setConfirmId(a.id)} className="!border-error/40 !text-error hover:!bg-error/5">
                  {t('adminArticles.delete')}
                </Button>
              )}
            </div>
          </div>
          {a.review_note && rejectId !== a.id && (
            <div className="mt-3 rounded-md bg-bg-soft px-3 py-2 text-[12.5px] text-muted">
              {tx('ملاحظة للكاتب', 'Note to the author')}: {a.review_note}
            </div>
          )}
          {rejectId === a.id && (
            <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-border-2 pt-3">
              <label className="min-w-[16rem] flex-1 text-[12px] font-semibold text-muted">
                {tx('سبب الرفض أو المطلوب تعديله (يظهر للكاتب)', 'Reason or what to change (shown to the author)')}
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-border px-3 py-2 text-[13px] font-normal text-navy"
                />
              </label>
              <Button variant="danger" size="sm" loading={review.isPending} onClick={() => review.mutate({ id: a.id, status: 'rejected', note })}>
                {tx('تأكيد', 'Confirm')}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setRejectId(null)}>
                {t('adminServices.cancel')}
              </Button>
            </div>
          )}
          </div>
        ))}
      </div>
    </div>
  )
}
