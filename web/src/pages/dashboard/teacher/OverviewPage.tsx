import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { listMyTaughtCourses } from '@/lib/courses'
import { listAssignmentsForTeacher } from '@/lib/assignments'
import { isNegotiationPhase, listAssignedRequests } from '@/lib/services'
import { STAGE_STYLES, stageLabel } from '@/lib/requestStages'
import { getMyPayoutAccount, listMyPayouts } from '@/lib/experts'
import { getMyServiceChatUnread, SERVICE_CHAT_UNREAD_KEY, unreadLabel } from '@/lib/serviceWorkspace'
import { Price } from '@/components/Riyal'
import { Icon, type IconName } from '@/components/ui/Icon'

export function TeacherOverviewPage() {
  const { profile } = useAuth()
  const { t, lang } = useLanguage()
  const ar = lang === 'ar'
  const coursesQuery = useQuery({
    queryKey: ['my-taught-courses', profile?.id],
    enabled: !!profile,
    queryFn: () => listMyTaughtCourses(profile!.id),
  })
  const assignmentsQuery = useQuery({
    queryKey: ['teacher-review-assignments', profile?.id],
    enabled: !!profile,
    queryFn: () => listAssignmentsForTeacher(profile!.id),
  })
  const requestsQuery = useQuery({
    queryKey: ['assigned-requests', profile?.id],
    enabled: !!profile,
    queryFn: () => listAssignedRequests(profile!.id),
  })

  const { data: unread } = useQuery({
    queryKey: SERVICE_CHAT_UNREAD_KEY,
    enabled: !!profile,
    queryFn: getMyServiceChatUnread,
    refetchInterval: 60_000,
  })
  const unreadMessages = unread?.asTrainer ?? 0

  const payoutsQuery = useQuery({
    queryKey: ['my-payouts', profile?.id],
    enabled: !!profile,
    queryFn: () => listMyPayouts(profile!.id),
  })
  const payouts = payoutsQuery.data ?? []
  const { data: payoutAccount } = useQuery({
    queryKey: ['my-payout-account', profile?.id],
    enabled: !!profile && payouts.length > 0,
    queryFn: () => getMyPayoutAccount(profile!.id),
  })
  const pendingCents = payouts.filter((p) => !p.paid_at).reduce((s, p) => s + p.amount_cents, 0)
  const paidCents = payouts.filter((p) => p.paid_at).reduce((s, p) => s + p.amount_cents, 0)

  const totalStudents =(coursesQuery.data ?? []).reduce((sum, c) => sum + c.enrolledCount, 0)
  const pendingReview = (assignmentsQuery.data ?? []).reduce((sum, a) => sum + (a.submittedCount - a.gradedCount), 0)
  const requests = requestsQuery.data ?? []
  const workingRequests = requests.filter((r) => r.status === 'paid' || r.status === 'in_progress')
  // Assigned but not paid yet: the trainer can already talk to the client here.
  const negotiatingRequests = requests.filter((r) => isNegotiationPhase(r.status))
  const activeRequests = [...negotiatingRequests, ...workingRequests]

  // The one thing to do next, in priority order.
  // A client waiting on a reply comes first: it is the quickest thing to lose.
  const next: { text: string; sub?: string; to: string; cta: string } = unreadMessages > 0
    ? {
        text: ar
          ? `لديك ${unreadLabel(unreadMessages, true)} من ${unreadMessages === 1 ? 'عميل' : 'العملاء'}`
          : `You have ${unreadLabel(unreadMessages, false)} from ${unreadMessages === 1 ? 'a client' : 'clients'}`,
        to: '/teacher/assigned',
        cta: ar ? 'اقرأ الرسائل' : 'Read messages',
      }
    : pendingReview > 0
    ? { text: ar ? `لديك ${pendingReview} تسليم بانتظار التصحيح` : `${pendingReview} submissions waiting to be graded`, to: '/teacher/review', cta: ar ? 'ابدأ التصحيح' : 'Start grading' }
    : negotiatingRequests.length > 0
      ? {
          text: ar
            ? `لديك ${negotiatingRequests.length} طلب في مرحلة الاتفاق مع العميل`
            : `${negotiatingRequests.length} requests are being agreed with the client`,
          sub: ar ? 'تواصل مع العميل لتوضيح المتطلبات قبل بدء العمل.' : 'Talk to the client to clarify the requirements before work starts.',
          to: '/teacher/assigned',
          cta: ar ? 'افتح المحادثة' : 'Open the chat',
        }
    : workingRequests.length > 0
      ? { text: ar ? `لديك ${workingRequests.length} طلب خدمة قيد التنفيذ` : `${workingRequests.length} service requests in progress`, to: '/teacher/assigned', cta: ar ? 'افتح الطلبات' : 'Open requests' }
      : { text: ar ? 'لا يوجد ما ينتظرك الآن — شارك معرفتك بمقال جديد.' : 'Nothing waiting — share your knowledge in a new article.', to: '/teacher/articles', cta: ar ? 'اكتب مقالًا' : 'Write an article' }

  const cards = [
    { value: coursesQuery.data?.length ?? 0, label: t('tOverview.myCourses'), to: '/teacher/courses', icon: 'book' as IconName },
    { value: totalStudents, label: t('tOverview.totalStudents'), to: '/teacher/students', icon: 'users' as IconName },
    { value: pendingReview, label: t('tOverview.pendingReview'), to: '/teacher/review', icon: 'clipboard' as IconName, hot: pendingReview > 0 },
    { value: activeRequests.length, label: ar ? 'طلبات خدمات نشطة' : 'Active service requests', to: '/teacher/assigned', icon: 'folder' as IconName, hot: activeRequests.length > 0 },
  ]

  return (
    <div>
      <div className="mb-1.5 font-heading text-xl font-bold text-navy">{t('tOverview.hello', { name: profile?.name ?? '' })}</div>
      <div className="mb-6 text-[13.5px] text-muted">{t('tOverview.subtitle')}</div>

      <div className="mb-6 rounded-2xl bg-gradient-to-br from-[#0d2748] to-[#0a1c34] p-6 text-white">
        <div className="mb-2 text-[12.5px] font-semibold uppercase tracking-wide text-gold">{ar ? 'خطوتك التالية' : 'Your next step'}</div>
        <div className={`text-[17px] font-semibold leading-7 ${next.sub ? 'mb-1' : 'mb-4'}`}>{next.text}</div>
        {next.sub && <div className="mb-4 text-[13px] text-white/70">{next.sub}</div>}
        <Link to={next.to} className="inline-flex rounded-lg bg-gold px-5 py-2.5 text-[13.5px] font-semibold text-navy no-underline hover:bg-gold-light">
          {next.cta}
        </Link>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className={`rounded-xl border bg-white p-5 text-center no-underline transition-all hover:-translate-y-0.5 hover:border-navy ${c.hot ? 'border-gold' : 'border-border'}`}
          >
            <div className="mb-1.5 flex justify-center text-accent"><Icon name={c.icon} size={20} /></div>
            <div className="font-heading text-[26px] font-bold text-navy">{c.value}</div>
            <div className="mt-1 text-[12.5px] text-muted">{c.label}</div>
          </Link>
        ))}
      </div>

      {payouts.length > 0 && (
        <div className="mb-6 rounded-2xl border border-gold/40 bg-white p-5">
          <div className="mb-3 flex items-center gap-2 text-[15px] font-bold text-navy"><Icon name="briefcase" className="text-accent" />{ar ? 'مستحقاتي' : 'My earnings'}</div>
          {payoutAccount === null && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gold/[0.08] px-3.5 py-2.5 text-[12.5px] text-navy">
              <span>{ar ? 'أضف حسابك البنكي ليتم صرف مستحقاتك.' : 'Add your bank account so your earnings can be paid.'}</span>
              <Link to="/teacher/account" className="font-semibold text-accent no-underline hover:underline">
                {ar ? 'إضافة الحساب' : 'Add account'}
              </Link>
            </div>
          )}
          <div className="mb-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-gold/[0.08] p-4">
              <div className="text-[12px] text-muted">{ar ? 'بانتظار الصرف' : 'Pending'}</div>
              <Price cents={pendingCents} locale={ar ? 'ar-SA' : 'en-US'} className="font-heading text-[22px] font-bold text-navy" />
            </div>
            <div className="rounded-xl bg-success-bg p-4">
              <div className="text-[12px] text-muted">{ar ? 'تم صرفها' : 'Paid'}</div>
              <Price cents={paidCents} locale={ar ? 'ar-SA' : 'en-US'} className="font-heading text-[22px] font-bold text-success" />
            </div>
          </div>
          <div className="flex flex-col divide-y divide-border">
            {payouts.slice(0, 8).map((p) => (
              <div key={p.request_id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-semibold text-navy">{p.subject}</span>
                  <span className="block truncate text-[12px] text-muted">{p.serviceTitle}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <Price cents={p.amount_cents} locale={ar ? 'ar-SA' : 'en-US'} className="text-[13px] font-semibold text-navy" />
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${p.paid_at ? 'bg-success-bg text-success' : 'bg-gold/20 text-accent'}`}>
                    {p.paid_at ? (ar ? 'مصروفة' : 'Paid') : ar ? 'معلّقة' : 'Pending'}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeRequests.length > 0 && (
        <div className="rounded-2xl border border-border bg-white p-5">
          <div className="mb-3 text-[15px] font-bold text-navy">{ar ? 'طلبات الخدمات المكلّف بها' : 'Your assigned requests'}</div>
          <div className="flex flex-col divide-y divide-border">
            {activeRequests.slice(0, 5).map((r) => (
              <Link key={r.id} to="/teacher/assigned" className="flex items-center justify-between gap-3 py-2.5 no-underline">
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-semibold text-navy">{r.subject}</span>
                  <span className="block truncate text-[12px] text-muted">{r.serviceTitle}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STAGE_STYLES[r.status]}`}>
                    {stageLabel(r.status, lang)}
                  </span>
                  <span className="text-[12px] text-muted">
                    {t('adminRequests.deliveryBy')}: {r.delivery_date}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
