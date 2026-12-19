import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { Price } from '@/components/Riyal'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import {
  isPaidPhase,
  listMyServiceRequests,
  listRequestInvoices,
  markMyRequestsSeen,
  moneySummary,
  startServiceCheckout,
  type RequestStatus,
  type ServiceRequestRow,
} from '@/lib/services'
import { getMyServiceChatUnread, getServicesActivity, SERVICE_CHAT_UNREAD_KEY, type ServiceActivity } from '@/lib/serviceWorkspace'
import { ServiceWorkspace } from '@/components/ServiceWorkspace'
import { ServiceChat } from '@/components/ServiceChat'
import { UnreadBadge } from '@/components/UnreadBadge'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { STAGE_STYLES, stageLabel } from '@/lib/requestStages'
import { DeliverablesBox } from '@/components/DeliverablesBox'
import { PAYMENTS_ENABLED } from '@/lib/config'
import { validateDiscount, type DiscountPreview } from '@/lib/discounts'
import { EmptyState } from '@/components/EmptyState'
import { LoadingState } from '@/components/LoadingState'
import { RequestStepper } from '@/components/RequestStepper'
import { ReviewPrompt } from '@/components/ReviewPrompt'

/**
 * Stripe redirects back to a fixed /my-requests URL, but the page itself
 * lives inside each role's dashboard — so this bounces the user to their
 * own dashboard's copy of it.
 */
export function MyRequestsRedirect() {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (!profile) return <Navigate to="/login" replace />
  // Institutions have no service-requests page — send them to their dashboard.
  if (profile.role === 'institution') return <Navigate to="/institution" replace />
  // The owner's copy lives at /owner/service-requests (not /owner/requests),
  // so route it explicitly — otherwise the owner lands on a 404.
  if (profile.role === 'owner') return <Navigate to="/owner/service-requests" replace />
  const base = profile.role === 'teacher' ? '/teacher' : '/student'
  return <Navigate to={`${base}/requests`} replace />
}

/**
 * "My Services" was folded into this page: old links (notifications, emails,
 * bookmarks) land here, keeping any ?open=<request id>.
 */
export function StudentServicesRedirect() {
  const { search } = useLocation()
  return <Navigate to={`/student/requests${search}`} replace />
}

export function MyRequestsPage() {
  const { profile } = useAuth()
  const { t, lang } = useLanguage()
  const tx = (a: string, e: string) => (lang === 'ar' ? a : e)
  const queryClient = useQueryClient()
  const [payingId, setPayingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  // Ids that had an unseen development on this page load — highlighted so the
  // requester can spot what changed, even after we clear the flag below.
  const [highlightIds, setHighlightIds] = useState<Set<string>>(new Set())
  const [promo, setPromo] = useState<Record<string, string>>({})
  const [applied, setApplied] = useState<Record<string, DiscountPreview>>({})
  const [checkingId, setCheckingId] = useState<string | null>(null)
  const [codeMsg, setCodeMsg] = useState<Record<string, string>>({})
  const seenCleared = useRef(false)
  // The request whose chat/workspace is unfolded; ?open=<id> picks it.
  const [searchParams] = useSearchParams()
  const [openId, setOpenId] = useState<string | null>(searchParams.get('open'))
  const autoOpened = useRef(false)

  const { data: requests, isLoading } = useQuery({
    queryKey: ['my-service-requests', profile?.id],
    enabled: !!profile,
    queryFn: () => listMyServiceRequests(profile!.id),
  })
  const ids = (requests ?? []).map((r) => r.id)
  const { data: invoices } = useQuery({
    queryKey: ['my-request-invoices', ids.join(',')],
    enabled: ids.length > 0,
    queryFn: () => listRequestInvoices(ids),
  })
  const { data: unread } = useQuery({
    queryKey: SERVICE_CHAT_UNREAD_KEY,
    enabled: !!profile,
    queryFn: getMyServiceChatUnread,
    refetchInterval: 60_000,
  })
  const { data: activity } = useQuery({
    queryKey: ['my-service-activity', ids.join(',')],
    enabled: ids.length > 0,
    queryFn: () => getServicesActivity(ids),
  })

  // With a single live request there is nothing to choose: unfold it.
  useEffect(() => {
    if (!requests || autoOpened.current) return
    autoOpened.current = true
    if (openId) return
    const live = requests.filter((r) => r.status !== 'cancelled')
    if (live.length === 1) setOpenId(live[0].id)
  }, [requests, openId])

  // Opening the list counts as seeing every development in it: remember which
  // rows were new (for the highlight), then clear the flags so the tab badge
  // resets. Runs once per mount, after the first successful load.
  useEffect(() => {
    if (!requests || seenCleared.current) return
    seenCleared.current = true
    const unseen = requests.filter((r) => r.student_unseen).map((r) => r.id)
    if (unseen.length === 0) return
    setHighlightIds(new Set(unseen))
    void markMyRequestsSeen().then(() => {
      void queryClient.invalidateQueries({ queryKey: ['my-requests-unseen', profile?.id] })
    })
  }, [requests, queryClient, profile?.id])

  const statusLabel = (s: RequestStatus) => stageLabel(s, lang)
  const billingPath = profile?.role === 'student' ? '/student/billing' : null

  const reasonMsg = (reason?: string) =>
    reason === 'new_users_only'
      ? t('checkout.reasonNewUsers')
      : reason === 'first_purchase_only'
        ? t('checkout.reasonFirstPurchase')
        : reason === 'too_many_attempts'
          ? t('checkout.tooManyAttempts')
          : t('checkout.invalidCode')

  const applyCode = async (id: string) => {
    const code = (promo[id] ?? '').trim()
    if (!code) return
    setCheckingId(id)
    setCodeMsg((m) => ({ ...m, [id]: '' }))
    setApplied((a) => {
      const next = { ...a }
      delete next[id]
      return next
    })
    const res = await validateDiscount({ code, requestId: id })
    setCheckingId(null)
    if (res.valid) setApplied((a) => ({ ...a, [id]: res }))
    else setCodeMsg((m) => ({ ...m, [id]: reasonMsg(res.reason) }))
  }

  const pay = async (id: string) => {
    if ((promo[id] ?? '').trim() && !applied[id]?.valid) {
      setError(t('checkout.verifyFirst'))
      return
    }
    setPayingId(id)
    setError('')
    try {
      const url = await startServiceCheckout(id, promo[id])
      window.location.href = url
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      setError(msg.includes('invalid_code') ? t('checkout.invalidCode') : msg || t('myRequests.payError'))
      setPayingId(null)
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 font-heading text-xl font-bold text-navy">{t('myRequests.title')}</div>
          <p className="text-[13px] leading-6 text-muted">
            {tx(
              'تابع مراحل كل طلب ودفعاته، وتواصل مع مدرّبك، واحضر الحصص واستلم الملفات من مكان واحد.',
              'Follow each request’s stages and payments, talk to your trainer, join sessions and get your files, all in one place.',
            )}
          </p>
        </div>
        <Link to="/services" className={buttonClasses(requests && requests.length > 0 ? 'outline' : 'primary', 'sm')}>
          {tx('اطلب خدمة جديدة', 'Request a new service')}
        </Link>
      </div>

      {isLoading && <LoadingState />}
      {requests && requests.length === 0 && (
        <EmptyState title={t('myRequests.empty')} description={t('myRequests.emptyHint')} />
      )}
      {error && <div className="mb-3 text-[13.5px] text-error">{error}</div>}

      {/* A delivered request is the moment to ask for a review. */}
      {profile?.role === 'student' && (requests ?? []).some((r) => r.status === 'done') && <ReviewPrompt />}

      <div className="flex flex-col gap-4">
        {(requests ?? []).map((r) => (
          <div
            key={r.id}
            className={`rounded-xl border bg-white p-5 ${
              highlightIds.has(r.id) ? 'border-accent ring-1 ring-accent/30' : 'border-border'
            }`}
          >
            <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <div className="text-[15.5px] font-semibold text-navy">{r.subject}</div>
                  {highlightIds.has(r.id) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                      {t('myRequests.newUpdate')}
                    </span>
                  )}
                </div>
                <div className="text-[12.5px] text-muted">
                  {r.serviceTitle}
                  {r.packageTitle ? ` · ${r.packageTitle}` : ''}
                </div>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${STAGE_STYLES[r.status]}`}>
                {statusLabel(r.status)}
              </span>
            </div>

            <RequestStepper status={r.status} />

            <div className="mb-3 text-[12.5px] text-muted">
              {t('adminRequests.deliveryBy')}: {r.delivery_date}
            </div>

            {!PAYMENTS_ENABLED && r.status === 'awaiting_payment' && (
              <div className="rounded-lg bg-success/10 p-3.5 text-[13px] leading-6 text-success">
                {t('myRequests.registeredNote')}
              </div>
            )}

            {PAYMENTS_ENABLED && r.status === 'awaiting_payment' && r.final_price_cents != null && (
              <div className="rounded-lg bg-gold/10 p-3.5">
                <div className="mb-2 text-[14px] text-navy">
                  {t('myRequests.amountDue')}:{' '}
                  {applied[r.id]?.valid ? (
                    <>
                      <span className="text-faint line-through">
                        <Price cents={applied[r.id].original_cents ?? 0} />
                      </span>{' '}
                      <span className="font-bold">
                        <Price cents={applied[r.id].discounted_cents ?? 0} />
                      </span>{' '}
                      <span className="text-accent">(−{applied[r.id].percent_off}%)</span>
                    </>
                  ) : (
                    <span className="font-bold">
                      <Price cents={r.final_price_cents} />
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={promo[r.id] ?? ''}
                    onChange={(e) => {
                      const v = e.target.value.toUpperCase()
                      setPromo((p) => ({ ...p, [r.id]: v }))
                      setApplied((a) => {
                        const n = { ...a }
                        delete n[r.id]
                        return n
                      })
                      setCodeMsg((m) => ({ ...m, [r.id]: '' }))
                    }}
                    placeholder={t('checkout.promoPh')}
                    className="w-40 rounded-md border border-border px-3 py-2 text-[13px]"
                  />
                  <button
                    onClick={() => void applyCode(r.id)}
                    disabled={!(promo[r.id] ?? '').trim() || checkingId === r.id}
                    className="rounded-md border border-navy px-4 py-2 text-[13px] font-semibold text-navy hover:bg-white disabled:opacity-50"
                  >
                    {checkingId === r.id ? t('checkout.checking') : t('checkout.apply')}
                  </button>
                  <button
                    onClick={() => void pay(r.id)}
                    disabled={payingId === r.id}
                    className="rounded-md bg-navy px-5 py-2.25 text-[13.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-60"
                  >
                    {payingId === r.id ? '...' : t('myRequests.payNow')}
                  </button>
                </div>
                {applied[r.id]?.valid && <div className="mt-2 text-[13px] font-semibold text-success">{t('checkout.valid')}</div>}
                {codeMsg[r.id] && <div className="mt-2 text-[13px] text-error">{codeMsg[r.id]}</div>}
              </div>
            )}

            {(() => {
              const m = moneySummary(r, invoices?.[r.id] ?? [])
              const due = (invoices?.[r.id] ?? []).find((i) => i.status === 'unpaid' || i.status === 'submitted')
              return (
                <>
                  {m.agreed != null && (
                    <div className="mb-3 rounded-lg bg-bg-soft p-3 text-[13px] text-navy">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          {tx('السعر المتفق عليه', 'Agreed price')}: <b><Price cents={m.agreed} /></b>
                        </span>
                        <span>
                          {tx('المدفوع', 'Paid')}: <b><Price cents={m.paid} /></b>
                        </span>
                        <span className={m.remaining ? 'text-accent' : 'text-success'}>
                          {tx('المتبقي', 'Remaining')}: <b><Price cents={m.remaining ?? 0} /></b>
                        </span>
                      </div>
                      {due && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span>
                            {due.status === 'submitted'
                              ? tx('استلمنا إيصالك، وسنؤكده قريبًا.', 'We received your receipt and will confirm it shortly.')
                              : due.kind === 'deposit'
                                ? tx('صدرت فاتورة الدفعة المقدمة لبدء العمل.', 'Your deposit invoice is ready, to start the work.')
                                : tx('صدرت فاتورة الدفعة النهائية لاستلام الملفات.', 'Your final invoice is ready, to receive the files.')}
                          </span>
                          {due.status === 'unpaid' && billingPath && (
                            <Link to={billingPath} className="rounded-md bg-navy px-3.5 py-1.5 text-[12.5px] font-semibold text-white no-underline">
                              {tx('ادفع الآن', 'Pay now')}
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {r.deposit_percent !== undefined && <DeliverablesBox requestId={r.id} manage={false} locked={!m.settled} />}
                </>
              )
            })()}

            {r.status === 'pending' && <div className="text-[13px] text-muted">{t('myRequests.pendingNote')}</div>}
            {r.status === 'negotiating' && (
              <div className="text-[13px] text-muted">{tx('نتواصل معك للاتفاق على التفاصيل والسعر.', 'We’re in touch with you to agree on the details and price.')}</div>
            )}
            {(r.status === 'paid' || r.status === 'in_progress') && (
              <div className="text-[13px] text-muted">{t('myRequests.paidNote')}</div>
            )}

            {r.status !== 'cancelled' && (
              <RequestWorkArea
                r={r}
                open={openId === r.id}
                onToggle={() => setOpenId(openId === r.id ? null : r.id)}
                unread={unread?.byRequest[r.id] ?? 0}
                activity={activity?.[r.id]}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * A request's chat and, once the deposit is paid, its full workspace
 * (journey steps, sessions, tasks, files and chat), folded under the request
 * so its whole journey lives on one page.
 */
function RequestWorkArea({
  r,
  open,
  onToggle,
  unread,
  activity,
}: {
  r: ServiceRequestRow
  open: boolean
  onToggle: () => void
  unread: number
  activity: ServiceActivity | undefined
}) {
  const { t, lang } = useLanguage()
  const tx = (a: string, e: string) => (lang === 'ar' ? a : e)
  const paid = isPaidPhase(r.status)
  return (
    <div className="mt-4 border-t border-border-2 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onToggle} aria-expanded={open} className={buttonClasses(open ? 'primary' : 'outline', 'sm')}>
          <Icon name={paid ? 'folder' : 'message'} />
          {paid ? tx('مساحة العمل والمحادثة', 'Workspace and chat') : tx('المحادثة', 'Chat')}
        </button>
        <UnreadBadge count={unread} />
        {activity && activity.sessions > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-medium text-accent">
            <Icon name="calendar" />
            {activity.sessions} {t('workspace.sessions')}
          </span>
        )}
        {activity && activity.tasks > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-navy/10 px-2 py-0.5 text-[11px] font-medium text-navy">
            <Icon name="clipboard" />
            {activity.tasks} {t('workspace.tasks')}
          </span>
        )}
      </div>

      {open && (
        <div className="mt-3">
          {paid ? (
            <ServiceWorkspace requestId={r.id} manage={false} isStudent />
          ) : (
            <>
              {/* Before payment the chat is with the admin, and with the
                  assigned trainer too once one is set during negotiation. */}
              <div className="mb-3 rounded-lg border border-border bg-bg-soft px-3.5 py-2.5 text-[12.5px] leading-6 text-navy">
                {r.assigneeName
                  ? tx(
                      `طلبك في مرحلة الاتفاق. يمكنك التواصل هنا مع المدرّب (${r.assigneeName}) والإدارة بخصوص المتطلبات والتفاصيل والسعر، وتُفتح مساحة العمل كاملة بعد سداد الدفعة المقدمة.`,
                      `Your request is in the agreement stage. You can talk here with your trainer (${r.assigneeName}) and the admin about requirements, details and price. The full workspace opens once the deposit is paid.`,
                    )
                  : tx(
                      'طلبك قيد المراجعة. يمكنك التواصل مع الإدارة هنا بخصوص التفاصيل والسعر، وبعد الاتفاق يُسند إليك مدرّب وتُفتح مساحة العمل كاملة بعد سداد الدفعة المقدمة.',
                      'Your request is under review. You can talk to the admin here about details and price. A trainer is then assigned, and the full workspace opens once the deposit is paid.',
                    )}
              </div>
              <ServiceChat requestId={r.id} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
