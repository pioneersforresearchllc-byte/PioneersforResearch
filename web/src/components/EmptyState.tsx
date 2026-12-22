import type { ReactNode } from 'react'
import { useLanguage } from '@/lib/i18n'

/**
 * Friendly placeholder for empty lists — a soft icon disc, a title, and an
 * optional line of guidance. Keeps empty screens from feeling broken. Pass
 * `action` to slot a call-to-action button/link beneath the text.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty-state flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-bg-soft/60 px-6 py-12 text-center">
      <div className="empty-state-ic mb-4 flex h-14 w-14 items-center justify-center rounded-2xl">
        {icon ?? <DefaultIcon />}
      </div>
      <div className="mb-1 text-[15px] font-semibold text-navy">{title}</div>
      {description && <div className="max-w-sm text-[13px] leading-6 text-muted">{description}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/**
 * Shown when a list could not be loaded: one calm line and a retry button
 * that runs the page's own refetch.
 */
export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  return (
    <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-error/40 bg-error-bg px-4 py-3.5 text-[13.5px] text-error">
      <span className="flex items-center gap-2.5">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5" />
          <path d="M12 16.2v.3" />
        </svg>
        {message ?? (ar ? 'تعذّر تحميل البيانات. تحقق من الاتصال ثم أعد المحاولة.' : 'Could not load this list. Check your connection and try again.')}
      </span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rounded-lg border border-error px-3.5 py-1.5 font-semibold hover:bg-error hover:text-white">
          {ar ? 'إعادة المحاولة' : 'Try again'}
        </button>
      )}
    </div>
  )
}

function DefaultIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3v4a1 1 0 0 0 1 1h4" />
      <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z" />
      <path d="M9 13h6" />
      <path d="M9 17h4" />
    </svg>
  )
}
