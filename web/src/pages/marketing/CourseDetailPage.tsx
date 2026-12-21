import { useEffect, useState } from 'react'
import { PaymentAck } from '@/components/Consent'
import { recordPaymentConsent } from '@/lib/legal'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { enrollFree, redeemCourseCode } from '@/lib/courses'
import { cardPaymentsOn, fetchSiteContent } from '@/lib/content'
import { cardPaymentError, startCardPayment } from '@/lib/payments'
import { PaymentMethodBadges, SecurePaymentNote } from '@/components/PaymentMethods'
import { NotPayableHere } from '@/components/NotPayableHere'
import { PAYMENTS_HERE } from '@/lib/platform'
import { validateDiscount, type DiscountPreview } from '@/lib/discounts'
import { useLanguage } from '@/lib/i18n'
import { money } from '@/components/Riyal'
import { GatedPrice } from '@/components/GatedPrice'
import { canonicalUrl, SITE_URL, useDocumentMeta, useJsonLd } from '@/lib/useDocumentMeta'
import { titleWithBrand } from '@/seo/meta'
import { hasCpd, lines, parseCpd } from '@/lib/cpd'
import { Icon, type IconName } from '@/components/ui/Icon'

/** SCFHS-required activity details: audience, objectives, outcomes, methods,
 *  assessment, sponsorship and speaker disclosures (shown before enrolment). */
function CpdDetails({ raw, ar, courseId }: { raw: unknown; ar: boolean; courseId: string }) {
  const cpd = parseCpd(raw)
  if (!hasCpd(cpd)) return null
  // Learner tools of the activity, each one click away (SCFHS asked for an
  // icon that opens the activity topics and downloads the scientific content).
  // Not signed in → login, then straight back to the chosen tab.
  const space = `/student/courses/${courseId}`
  const tools: [IconName, string, string][] = ar
    ? [
        ['folder', 'محاور النشاط وتحميل المحتوى العلمي', `${space}?tab=content`],
        ['video', 'الجلسات المباشرة', `${space}?tab=lectures`],
        ['clipboard', 'الاختبار', `${space}?tab=quiz`],
        ['star', 'نموذج تقييم النشاط والمتحدثين', `${space}?tab=evaluation`],
        ['clock', 'سجل حضوري', `${space}?tab=attendance`],
        ['message', 'الأسئلة والنقاش', `${space}?tab=qa`],
      ]
    : [
        ['folder', 'Activity topics & download content', `${space}?tab=content`],
        ['video', 'Live sessions', `${space}?tab=lectures`],
        ['clipboard', 'Assessment', `${space}?tab=quiz`],
        ['star', 'Activity & speaker evaluation', `${space}?tab=evaluation`],
        ['clock', 'My attendance', `${space}?tab=attendance`],
        ['message', 'Q&A & discussion', `${space}?tab=qa`],
      ]
  const h = 'mb-1.5 text-[15px] font-bold text-navy'
  const p = 'text-[14px] leading-7 text-muted-2 whitespace-pre-line'
  const list = (text: string) => (
    <ul className="list-disc ps-5 text-[14px] leading-7 text-muted-2">
      {lines(text).map((l, i) => (
        <li key={i}>{l}</li>
      ))}
    </ul>
  )
  return (
    <div className="mb-6 flex flex-col gap-4 rounded-lg border border-border-2 bg-bg-soft p-4 md:p-5">
      {(cpd.hours || cpd.accreditationNo) && (
        <div className="rounded-md bg-white px-3.5 py-2.5 text-[13.5px] font-semibold text-navy">
          {cpd.hours && <span>{ar ? 'ساعات التعليم المستمر' : 'CPD hours'}: {cpd.hours}</span>}
          {cpd.hours && cpd.accreditationNo && <span className="mx-2 text-faint">·</span>}
          {cpd.accreditationNo && (
            <span>
              {ar ? 'رقم الاعتماد' : 'Accreditation no.'}: <span dir="ltr">{cpd.accreditationNo}</span>
            </span>
          )}
        </div>
      )}
      <section>
        <h2 className={h}>{ar ? 'أدوات النشاط للمتدرب' : 'Learner tools'}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {tools.map(([icon, label, to]) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-2 rounded-md border border-border bg-white px-3 py-2.5 text-[13px] font-semibold text-navy no-underline hover:border-navy"
            >
              <Icon name={icon} size={18} className="text-accent" />
              <span>{label}</span>
            </Link>
          ))}
        </div>
        <p className="mt-1.5 text-[12px] text-muted">
          {ar ? 'تتطلب الدخول بحساب متدرب والتسجيل في النشاط.' : 'Requires signing in as a learner and enrolling in the activity.'}
        </p>
      </section>
      {cpd.audience && (
        <section>
          <h2 className={h}>{ar ? 'الفئة المستهدفة' : 'Target audience'}</h2>
          <p className={p}>{cpd.audience}</p>
        </section>
      )}
      {cpd.topics && (
        <section>
          <h2 className={h}>{ar ? 'محاور النشاط' : 'Activity topics'}</h2>
          {list(cpd.topics)}
        </section>
      )}
      {cpd.objectives && (
        <section>
          <h2 className={h}>{ar ? 'الأهداف التعليمية' : 'Learning objectives'}</h2>
          <p className="mb-1 text-[13px] text-muted">{ar ? 'في نهاية النشاط سيكون المشارك قادرًا على:' : 'By the end of the activity, participants will be able to:'}</p>
          {list(cpd.objectives)}
        </section>
      )}
      {cpd.outcomes && (
        <section>
          <h2 className={h}>{ar ? 'مخرجات التعلم' : 'Learning outcomes'}</h2>
          {list(cpd.outcomes)}
        </section>
      )}
      {cpd.methods && (
        <section>
          <h2 className={h}>{ar ? 'أساليب التعلم' : 'Learning methods'}</h2>
          <p className={p}>{cpd.methods}</p>
        </section>
      )}
      {cpd.assessment && (
        <section>
          <h2 className={h}>{ar ? 'التقييم ومتطلبات الشهادة' : 'Assessment & certificate requirements'}</h2>
          <p className={p}>{cpd.assessment}</p>
        </section>
      )}
      {cpd.speakers.length > 0 && (
        <section>
          <h2 className={h}>{ar ? 'المتحدثون وإفصاحاتهم' : 'Speakers & disclosures'}</h2>
          <div className="flex flex-col gap-2">
            {cpd.speakers.map((s, i) => (
              <div key={i} className="rounded-md bg-white px-3.5 py-2.5">
                <div className="text-[14px] font-semibold text-navy">{s.name}</div>
                {s.credentials && <div className="text-[12.5px] text-muted">{s.credentials}</div>}
                <div className="mt-1 text-[12.5px] leading-6 text-muted-2">
                  <span className="font-semibold">{ar ? 'الإفصاح: ' : 'Disclosure: '}</span>
                  {s.disclosure || '—'}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <section>
        <h2 className={h}>{ar ? 'الرعاية التجارية' : 'Commercial support'}</h2>
        <p className={p}>
          {cpd.sponsorship
            ? `${cpd.sponsorship}\n${ar ? 'لا يؤثر الراعي في المحتوى أو أساليب التعلم أو اختيار المتحدثين، ولا يُسمح له بالإعلان خلال النشاط.' : 'The sponsor has no influence on content, methods or speakers and may not advertise during the activity.'}`
            : ar
              ? 'لا توجد رعاية تجارية لهذا النشاط، وقد طُوّر باستقلال تام عن أي جهة تجارية.'
              : 'This activity has no commercial sponsorship and was developed independently of any commercial interest.'}
        </p>
        <Link to="/disclosure-policy" className="mt-1 inline-block text-[12.5px] text-navy underline underline-offset-4">
          {ar ? 'سياسة الإفصاح وتضارب المصالح' : 'Disclosure & conflict-of-interest policy'}
        </Link>
      </section>
    </div>
  )
}

function formatSar(cents: number, t: ReturnType<typeof useLanguage>['t']) {
  if (cents === 0) return t('course.free')
  return <GatedPrice cents={cents} />
}

interface CourseDetail {
  id: string
  title: string
  description: string
  title_en: string | null
  description_en: string | null
  duration_label: string
  price_cents: number
  original_price_cents: number | null
  image_url: string | null
  capacity: number | null
  kind: 'course' | 'program'
  code_only: boolean
  cpd?: unknown
  avg_rating: number
  rating_count: number
  enrolledCount: number
}

function useCourseDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['course-detail', id],
    enabled: !!id,
    queryFn: async (): Promise<CourseDetail | null> => {
      const { data: course, error } = await supabase
        .from('courses')
        // select('*') so the not-yet-migrated `code_only` column can't break
        // this query on the live site before migration 0045 is applied.
        .select('*')
        .eq('id', id!)
        .maybeSingle()
      if (error) throw error
      if (!course) return null

      const [{ data: stats }, { count: enrolledCount }] = await Promise.all([
        supabase.from('course_stats').select('avg_rating, rating_count').eq('course_id', id!).maybeSingle(),
        supabase.from('enrollments').select('id', { count: 'exact', head: true }).eq('course_id', id!),
      ])

      return {
        ...course,
        avg_rating: Number(stats?.avg_rating ?? 0),
        rating_count: stats?.rating_count ?? 0,
        enrolledCount: enrolledCount ?? 0,
      }
    },
  })
}

function useMyRating(courseId: string | undefined, studentId: string | undefined) {
  return useQuery({
    queryKey: ['course-my-rating', courseId, studentId],
    enabled: !!courseId && !!studentId,
    queryFn: async (): Promise<number> => {
      const { data } = await supabase
        .from('course_ratings')
        .select('stars')
        .eq('course_id', courseId!)
        .eq('student_id', studentId!)
        .maybeSingle()
      return data?.stars ?? 0
    },
  })
}

function useMyEnrollment(courseId: string | undefined, studentId: string | undefined) {
  return useQuery({
    queryKey: ['course-my-enrollment', courseId, studentId],
    enabled: !!courseId && !!studentId,
    queryFn: async (): Promise<boolean> => {
      const { data } = await supabase
        .from('enrollments')
        .select('id')
        .eq('course_id', courseId!)
        .eq('student_id', studentId!)
        .maybeSingle()
      return !!data
    },
  })
}

export function CourseDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { session, profile } = useAuth()
  const { t, lang } = useLanguage()
  const queryClient = useQueryClient()
  const { data: course, isLoading } = useCourseDetail(id)
  const { data: myRating } = useMyRating(id, profile?.role === 'student' ? profile.id : undefined)
  const { data: alreadyEnrolled } = useMyEnrollment(id, profile?.role === 'student' ? profile.id : undefined)
  const [enrollBusy, setEnrollBusy] = useState(false)
  const { data: siteContent } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  const cardOn = cardPaymentsOn(siteContent)
  const [enrollError, setEnrollError] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [applied, setApplied] = useState<DiscountPreview | null>(null)
  const [checking, setChecking] = useState(false)
  const [codeMsg, setCodeMsg] = useState('')
  const [showAccessCode, setShowAccessCode] = useState(false)
  const [accessCode, setAccessCode] = useState('')
  const [redeeming, setRedeeming] = useState(false)
  const [accessMsg, setAccessMsg] = useState('')
  const paymentStatus = searchParams.get('payment')
  const studentId = profile?.role === 'student' ? profile.id : undefined

  // Per-course SEO + link preview, and Course structured data.
  const metaTitle = course ? (lang === 'en' ? course.title_en || course.title : course.title) : 'الدورات التدريبية'
  const metaDesc = course
    ? (lang === 'en' ? course.description_en || course.description : course.description).replace(/\s+/g, ' ').trim().slice(0, 155)
    : undefined
  useDocumentMeta(titleWithBrand(metaTitle, lang), metaDesc || undefined, { image: course?.image_url })
  useJsonLd(
    course && {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: metaTitle,
      description: metaDesc || metaTitle,
      url: canonicalUrl(`/course/${course.id}`),
      inLanguage: lang,
      provider: { '@id': `${SITE_URL}/#organization` },
      ...(course.image_url ? { image: course.image_url } : {}),
      ...(!course.code_only
        ? { offers: { '@type': 'Offer', price: (course.price_cents / 100).toFixed(2), priceCurrency: 'SAR', category: course.price_cents > 0 ? 'Paid' : 'Free' } }
        : {}),
    },
  )

  // Stripe redirects back here right after checkout, but the actual
  // enrollment is created asynchronously by the webhook — poll briefly
  // instead of making the user manually refresh.
  useEffect(() => {
    if (paymentStatus !== 'success' || !id || !studentId || alreadyEnrolled) return
    const interval = setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: ['course-my-enrollment', id, studentId] })
    }, 2000)
    const timeout = setTimeout(() => clearInterval(interval), 20000)
    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [paymentStatus, id, studentId, alreadyEnrolled, queryClient])

  const rate = async (stars: number) => {
    if (!session || profile?.role !== 'student') {
      navigate('/login')
      return
    }
    await supabase.from('course_ratings').upsert({ course_id: id!, student_id: profile.id, stars })
    queryClient.invalidateQueries({ queryKey: ['course-my-rating', id, profile.id] })
    queryClient.invalidateQueries({ queryKey: ['course-detail', id] })
  }

  const isFull = !!course && course.capacity != null && course.enrolledCount >= course.capacity
  // Signed-out visitors are sent to sign in first, and are asked when they come back to pay.
  const needsAck = !!course && !course.code_only && course.price_cents > 0 && !isFull && !!session && profile?.role === 'student'

  const subscribe = async () => {
    if (!session) {
      navigate('/login', { state: { resumeSubscribeCourseId: id } })
      return
    }
    if (profile?.role !== 'student' || !course) return
    if (needsAck && !agreed) return

    if (course.price_cents === 0) {
      if (isFull) return
      setEnrollBusy(true)
      setEnrollError('')
      try {
        await enrollFree(course.id, profile.id)
        await queryClient.invalidateQueries({ queryKey: ['course-my-enrollment', id, profile.id] })
        await queryClient.invalidateQueries({ queryKey: ['course-detail', id] })
      } catch (e) {
        setEnrollError(e instanceof Error ? e.message : t('course.enrollError'))
      } finally {
        setEnrollBusy(false)
      }
      return
    }

    // If a code was typed it must be verified (valid) before paying.
    if (promoCode.trim() && !(applied && applied.valid)) {
      setEnrollError(t('checkout.verifyFirst'))
      return
    }

    setEnrollBusy(true)
    setEnrollError('')
    try {
      await recordPaymentConsent(profile.id, `course:${course.id}`)
      if (cardOn) {
        try {
          window.location.href = await startCardPayment({ kind: 'course', courseId: course.id, code: promoCode.trim() || undefined })
        } catch (e) {
          setEnrollError(cardPaymentError(e instanceof Error ? e.message : '', lang === 'ar'))
          setEnrollBusy(false)
        }
        return
      }
      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: { courseId: course.id, code: promoCode.trim() || undefined },
      })
      const result = data as { url?: string; error?: string } | null
      if (error || !result?.url) {
        const reason = result?.error || (error instanceof Error ? error.message : '')
        setEnrollError(reason.includes('invalid_code') ? t('checkout.invalidCode') : reason || t('course.enrollError'))
        return
      }
      window.location.href = result.url
    } catch (e) {
      const reason = e instanceof Error ? e.message : ''
      setEnrollError(reason === 'consent_required' ? cardPaymentError(reason, lang === 'ar') : reason || t('course.enrollError'))
      setEnrollBusy(false)
    }
  }

  const reasonMsg = (reason?: string) =>
    reason === 'new_users_only'
      ? t('checkout.reasonNewUsers')
      : reason === 'first_purchase_only'
        ? t('checkout.reasonFirstPurchase')
        : reason === 'too_many_attempts'
          ? t('checkout.tooManyAttempts')
          : t('checkout.invalidCode')

  const redeem = async () => {
    if (!session) {
      navigate('/login', { state: { resumeSubscribeCourseId: id } })
      return
    }
    if (!course || !accessCode.trim()) return
    setRedeeming(true)
    setAccessMsg('')
    try {
      await redeemCourseCode(course.id, accessCode.trim())
      await queryClient.invalidateQueries({ queryKey: ['course-my-enrollment', id, studentId] })
      await queryClient.invalidateQueries({ queryKey: ['course-detail', id] })
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      setAccessMsg(
        msg.includes('too_many_attempts')
          ? t('checkout.tooManyAttempts')
          : msg.includes('invalid_code')
            ? t('course.redeemInvalid')
            : msg || t('course.redeemInvalid'),
      )
    } finally {
      setRedeeming(false)
    }
  }

  const applyCode = async () => {
    if (!session) {
      navigate('/login', { state: { resumeSubscribeCourseId: id } })
      return
    }
    if (!course || !promoCode.trim()) return
    setChecking(true)
    setCodeMsg('')
    setApplied(null)
    const res = await validateDiscount({ code: promoCode.trim(), courseId: course.id })
    setChecking(false)
    if (res.valid) setApplied(res)
    else setCodeMsg(reasonMsg(res.reason))
  }

  if (isLoading) return <div className="px-4 py-12 text-center text-muted md:px-16 md:py-20">...</div>
  if (!course) {
    return (
      <div className="px-4 py-12 text-center md:px-16 md:py-20">
        <div className="mb-4 text-muted">{t('course.notFound')}</div>
        <Link to="/" className="text-navy no-underline">
          {t('course.backHome')}
        </Link>
      </div>
    )
  }

  return (
    <div className="px-4 py-12 md:px-16 md:py-20">
      <Link to="/#courses" className="mb-5 inline-block text-[13px] text-muted no-underline">
        {t('course.back')}
      </Link>
      <div className="mx-auto max-w-160 rounded-[10px] border border-border bg-white p-5 md:p-9">
        {course.image_url && (
          <img
            src={course.image_url}
            className="mb-5.5 block aspect-[1.8] w-full rounded-lg object-cover"
            alt=""
          />
        )}
        <h1 className="font-heading mb-3.5 text-[26px] font-bold text-navy">
          {lang === 'en' ? course.title_en || course.title : course.title}
        </h1>
        {course.rating_count > 0 && <div className="mb-4.5 flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              className={`text-[17px] ${n <= Math.round(course.avg_rating) ? 'text-gold' : 'text-border'}`}
            >
              ★
            </span>
          ))}
          <span className="text-[13px] text-muted">
            {course.avg_rating.toFixed(1)} ({t('course.ratingCount', { count: String(course.rating_count) })})
          </span>
        </div>}
        <p className="mb-6 text-[15.5px] leading-[2] text-muted-2">
          {lang === 'en' ? course.description_en || course.description : course.description}
        </p>
        <CpdDetails raw={course.cpd} ar={lang === 'ar'} courseId={course.id} />
        <div className="mb-5.5 flex flex-wrap items-center justify-between gap-2 border-y border-border-2 py-4.5">
          <div className="text-sm font-semibold text-accent">{course.duration_label}</div>
          <div className="flex flex-wrap items-center gap-3">
            {course.capacity != null && (
              <span className="text-[12.5px] text-muted">
                {t('course.seatsLeft', { count: String(Math.max(course.capacity - course.enrolledCount, 0)) })}
              </span>
            )}
            {course.code_only ? (
              <span className="rounded-full bg-navy/10 px-3 py-1 text-[13px] font-semibold text-navy">
                {t('course.codeOnlyBadge')}
              </span>
            ) : PAYMENTS_HERE || course.price_cents === 0 ? (
              <>
                {course.original_price_cents && course.original_price_cents > course.price_cents && (
                  <span className="ml-2.5 text-sm text-faint line-through">
                    {formatSar(course.original_price_cents, t)}
                  </span>
                )}
                <span className="text-xl font-bold text-navy">{formatSar(course.price_cents, t)}</span>
              </>
            ) : null}
          </div>
        </div>
        <div className="mb-5.5 flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              onClick={() => void rate(n)}
              className={`cursor-pointer text-xl ${n <= (myRating ?? 0) ? 'text-gold' : 'text-border'}`}
            >
              ★
            </span>
          ))}
        </div>
        {profile?.role !== 'teacher' && (
          <>
            {alreadyEnrolled ? (
              <Link
                to={`/student/courses/${course.id}`}
                className="block w-full rounded-md bg-success py-4 text-center text-[15px] font-semibold text-white no-underline hover:opacity-90"
              >
                {t('course.alreadyEnrolled')}
              </Link>
            ) : !PAYMENTS_HERE && (course.price_cents > 0 || course.code_only) ? (
              <NotPayableHere what="course" />
            ) : (
              <>
                {course.price_cents > 0 && !isFull && (
                  <div className="mb-2.5">
                    <div className="flex gap-2">
                      <input
                        value={promoCode}
                        onChange={(e) => {
                          setPromoCode(e.target.value.toUpperCase())
                          setApplied(null)
                          setCodeMsg('')
                        }}
                        placeholder={t('checkout.promoPh')}
                        className="min-w-0 flex-1 rounded-md border border-border px-3.5 py-2.5 text-[14px]"
                      />
                      <button
                        onClick={() => void applyCode()}
                        disabled={!promoCode.trim() || checking}
                        className="shrink-0 rounded-md border border-navy px-4 py-2.5 text-[13.5px] font-semibold text-navy hover:bg-bg-soft disabled:opacity-50"
                      >
                        {checking ? t('checkout.checking') : t('checkout.apply')}
                      </button>
                    </div>
                    {applied?.valid && (
                      <div className="mt-2 flex items-center gap-2 text-[13.5px]">
                        <span className="font-semibold text-success">{t('checkout.valid')}</span>
                        <span className="text-faint line-through">{formatSar(applied.original_cents ?? 0, t)}</span>
                        <span className="font-bold text-navy">{formatSar(applied.discounted_cents ?? 0, t)}</span>
                        <span className="text-accent">(−{applied.percent_off}%)</span>
                      </div>
                    )}
                    {codeMsg && <div className="mt-2 text-[13px] text-error">{codeMsg}</div>}
                  </div>
                )}
                {needsAck && (
                  <div className="mb-3">
                    <PaymentAck checked={agreed} onChange={setAgreed} action={lang === 'ar' ? 'اشترك وادفع' : 'Subscribe and pay'} />
                  </div>
                )}
                {!course.code_only && (
                  <button
                    onClick={() => void subscribe()}
                    disabled={enrollBusy || isFull || (needsAck && !agreed)}
                    className="btn-sheen w-full rounded-full bg-navy py-4 text-[15px] font-semibold text-white transition-all hover:bg-navy-hover active:scale-[0.98] disabled:opacity-50"
                  >
                    {isFull
                      ? t('course.full')
                      : enrollBusy
                        ? course.price_cents === 0
                          ? t('course.enrolling')
                          : t('course.redirectingToPayment')
                        : course.price_cents === 0
                          ? t('course.enrollFree')
                          : t('course.subscribeAndPay', {
                              price: money(applied?.valid ? applied.discounted_cents ?? 0 : course.price_cents, 'ar-SA'),
                            })}
                  </button>
                )}
                {!course.code_only && cardOn && course.price_cents > 0 && !isFull && (
                  <div className="mt-3 flex flex-col items-center gap-2">
                    <PaymentMethodBadges className="justify-center" />
                    <SecurePaymentNote ar={lang === 'ar'} />
                  </div>
                )}
              </>
            )}

            {PAYMENTS_HERE && !alreadyEnrolled && !isFull && (
              <div className={course.code_only ? '' : 'mt-3 border-t border-border pt-3'}>
                {!course.code_only && !showAccessCode ? (
                  <button onClick={() => setShowAccessCode(true)} className="text-[13px] font-semibold text-navy hover:underline">
                    {t('course.haveCode')}
                  </button>
                ) : (
                  <div className="flex flex-col gap-2">
                    {course.code_only && (
                      <div className="text-[13px] leading-6 text-muted">{t('course.codeOnlyNote')}</div>
                    )}
                    <div className="flex gap-2">
                      <input
                        value={accessCode}
                        onChange={(e) => setAccessCode(e.target.value)}
                        placeholder={t('course.codePh')}
                        className="min-w-0 flex-1 rounded-md border border-border px-3.5 py-2.5 text-[14px]"
                      />
                      <button
                        onClick={() => void redeem()}
                        disabled={!accessCode.trim() || redeeming}
                        className="shrink-0 rounded-full bg-navy px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
                      >
                        {redeeming ? t('course.redeeming') : t('course.redeem')}
                      </button>
                    </div>
                    {accessMsg && <div className="text-[13px] text-error">{accessMsg}</div>}
                  </div>
                )}
              </div>
            )}
          </>
        )}
        {enrollError && <div className="mt-3 text-center text-[13px] text-error">{enrollError}</div>}
        {paymentStatus === 'success' && !alreadyEnrolled && (
          <div className="mt-3 text-center text-[13px] text-muted">{t('course.paymentProcessing')}</div>
        )}
        {paymentStatus === 'success' && alreadyEnrolled && (
          <div className="mt-3 text-center text-[13px] text-success">{t('course.paymentSuccess')}</div>
        )}
        {paymentStatus === 'cancelled' && (
          <div className="mt-3 flex items-center justify-center gap-2 text-center text-[13px] text-muted">
            {t('course.paymentCancelled')}
            <button
              onClick={() => setSearchParams({})}
              className="font-semibold text-navy underline underline-offset-2"
            >
              {t('course.dismiss')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
