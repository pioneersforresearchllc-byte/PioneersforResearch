import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n'
import { useDocumentMeta } from '@/lib/useDocumentMeta'
import { PageHero } from '@/components/PageHero'
import { demoLinks } from '@/lib/cpdDemo'

/** /cpd/guide — a role-based user guide (coordinator / trainer / learner) that
 *  shows, step by step, how each role uses the platform, with a direct link to
 *  every step on the demo CPD activity. Public (readable without signing in);
 *  the step links open inside the platform. Built for the SCFHS review. */
export function CpdGuidePage() {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)
  // Direct link per role: /cpd/guide#coordinator | #trainer | #learner.
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
    return () => window.clearTimeout(t)
  }, [hash])
  useDocumentMeta(
    tx('دليل المستخدم حسب الدور | الرواد الاستشارية للتدريب والأبحاث', 'Role user guide | Pioneers Consulting for Training and Research'),
    tx(
      'دليل استخدام المنصة للمنسق والمدرّب والمتدرّب خطوة بخطوة، مع روابط مباشرة لكل خاصية على النشاط التجريبي.',
      'Step-by-step platform guide for the coordinator, trainer and learner, with direct links to every feature on the demo activity.',
    ),
  )

  // role → ordered steps; each step has a label and a direct link into the platform.
  type Step = { t: string; to: string; note?: string }
  const roles: { key: string; icon: string; title: string; who: string; steps: Step[] }[] = [
    {
      key: 'coordinator',
      icon: '🗂️',
      title: tx('المنسّق / الإدارة', 'Coordinator / Admin'),
      who: tx('يخطّط الأنشطة ويعتمد المحتوى والحضور ويتابع المؤشرات.', 'Plans activities, approves content and attendance, and tracks indicators.'),
      steps: [
        { t: tx('تسجيل الدخول بحساب الإدارة (تبويب «الإدارة»)', 'Sign in with the admin account (the “Admin” tab)'), to: demoLinks.login },
        { t: tx('إدارة النشاط ومحتواه العلمي ورفع الملفات', 'Manage the activity, its scientific content and file uploads'), to: demoLinks.ownerSpace },
        { t: tx('جدولة الجلسات ورابط الحضور ورصد حضور المتدربين', 'Schedule sessions, share the check-in link and record attendance'), to: demoLinks.ownerLectures, note: tx('تبويب «المحاضرات والحضور» داخل مساحة النشاط', 'The “Lectures & attendance” tab in the activity space') },
        { t: tx('تقارير ومؤشرات التعليم المستمر', 'CPD reports and indicators'), to: demoLinks.ownerReports },
        { t: tx('النماذج المعتمدة (تقييم، إفصاح، حضور، اختبار)', 'Approved forms (evaluation, disclosure, attendance, assessment)'), to: demoLinks.forms },
      ],
    },
    {
      key: 'trainer',
      icon: '🎓',
      title: tx('المدرّب / المحاضر', 'Trainer / Lecturer'),
      who: tx('يقدّم المحتوى ويدير الجلسات المباشرة ويعتمد الحضور.', 'Delivers content, runs live sessions and marks attendance.'),
      steps: [
        { t: tx('تسجيل الدخول بحساب المدرّب (تبويب «مدرّب»)', 'Sign in with the trainer account (the “Trainer” tab)'), to: demoLinks.login },
        { t: tx('مساحة الدورة: المحتوى والمحاضرات والمتدربون', 'Course space: content, lectures and learners'), to: demoLinks.teacherSpace },
        { t: tx('فتح غرفة المؤتمر المرئي والصوتي كمضيف', 'Open the audio/video conference room as host'), to: demoLinks.videoRoom },
        { t: tx('عرض رابط الحضور ورمز QR ورصد حضور المتدربين', 'Show the check-in link/QR and record learners’ attendance'), to: demoLinks.teacherLectures, note: tx('تبويب «المحاضرات والحضور»', 'The “Lectures & attendance” tab') },
        { t: tx('متابعة المتدربين وتقدّمهم في المحتوى', 'Follow learners and their content progress'), to: demoLinks.teacherStudents, note: tx('ونتائج الاختبار والتقييم يتابعها المنسق في تقارير التعليم المستمر', 'Assessment and evaluation results are followed by the coordinator in the CPD reports') },
      ],
    },
    {
      key: 'learner',
      icon: '🧑‍⚕️',
      title: tx('المتدرّب / المتعلّم', 'Learner / Trainee'),
      who: tx('يلتحق بالنشاط ويدرس المحتوى ويحضر ويختبر ويقيّم ويحصل على الشهادة.', 'Enrols, studies the content, attends, takes the assessment, evaluates and earns the certificate.'),
      steps: [
        { t: tx('تسجيل الدخول بحساب المتدرّب (تبويب «طالب»)', 'Sign in with the learner account (the “Student” tab)'), to: demoLinks.login },
        { t: tx('صفحة النشاط والالتحاق به', 'The activity page and enrolment'), to: demoLinks.activity },
        { t: tx('محاور النشاط وتحميل المحتوى العلمي', 'Activity axes and downloading the scientific content'), to: demoLinks.content },
        { t: tx('حضور الجلسات المباشرة', 'Attend the live sessions'), to: demoLinks.lectures },
        { t: tx('تسجيل الحضور الذاتي برابط أو QR', 'Self check-in by link or QR'), to: demoLinks.checkin },
        { t: tx('أداء الاختبار الإلكتروني', 'Take the electronic assessment'), to: demoLinks.quiz },
        { t: tx('تعبئة نموذج تقييم النشاط والمتحدثين', 'Complete the activity & speaker evaluation'), to: demoLinks.evaluation },
        { t: tx('سجل الحضور الخاص بي', 'My attendance record'), to: demoLinks.attendance },
      ],
    },
  ]

  return (
    <div>
      <PageHero
        eyebrow={tx('التطوير المهني المستمر', 'Continuing Professional Development')}
        title={tx('دليل المستخدم حسب الدور', 'Role-based user guide')}
        subtitle={tx(
          'كيف يستخدم المنسّق والمدرّب والمتدرّب المنصّة خطوة بخطوة — كل خطوة برابط مباشر يفتحها على النشاط التجريبي.',
          'How the coordinator, trainer and learner use the platform step by step — each step is a direct link that opens it on the demo activity.',
        )}
      />

      <div className="mx-auto max-w-5xl px-4 py-10 md:px-8 md:py-14">
        {/* Access note */}
        <div className="mb-8 rounded-2xl border border-border-2 bg-bg-soft p-5">
          <div className="mb-1.5 text-[14px] font-bold text-navy">{tx('قبل البدء', 'Before you start')}</div>
          <p className="text-[13.5px] leading-7 text-muted-2">
            {tx(
              'روابط الخطوات تفتح داخل المنصّة وتتطلّب تسجيل الدخول بالدور المناسب من صفحة الدخول الموحّدة. وبيانات الدخول التجريبية لكافة الأدوار مُتاحة للهيئة. والنشاط التجريبي المُفعَّل هو:',
              'The step links open inside the platform and require signing in with the matching role from the unified login page. Demo credentials for all roles are available to the Commission. The enabled demo activity is:',
            )}
          </p>
          <Link to={demoLinks.activity} className="mt-2 inline-block text-[13.5px] font-semibold text-navy underline decoration-gold/60 underline-offset-4">
            {tx('النشاط التجريبي: أساسيات الممارسة المبنية على الدليل ↗', 'Demo activity: Foundations of evidence-based practice ↗')}
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {roles.map((r) => (
            <section key={r.key} id={r.key} className="scroll-mt-24 flex flex-col rounded-2xl border border-border bg-white p-5 shadow-[0_12px_30px_-24px_rgba(11,31,58,0.5)]">
              <div className="mb-1 flex items-center gap-2.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/15 text-[22px]" aria-hidden>{r.icon}</span>
                <h2 className="font-heading text-[18px] font-bold text-navy">{r.title}</h2>
              </div>
              <p className="mb-4 text-[13px] leading-6 text-muted">{r.who}</p>
              <ol className="flex flex-col gap-2.5">
                {r.steps.map((s, i) => (
                  <li key={i}>
                    <Link
                      to={s.to}
                      className="group flex items-start gap-2.5 rounded-xl border border-border bg-bg-soft/50 p-3 no-underline hover:border-navy"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-[12px] font-bold text-white">{i + 1}</span>
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-semibold leading-6 text-navy">{s.t}</span>
                        {s.note && <span className="block text-[11.5px] text-muted">{s.note}</span>}
                        <span className="text-[11.5px] font-semibold text-accent group-hover:underline">{tx('افتح داخل المنصة ↗', 'Open in the platform ↗')}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-br from-navy to-[#14335c] p-5 text-white">
          <p className="max-w-2xl text-[13.5px] leading-7 text-white/90">
            {tx(
              'تُحتسب ساعات التطوير المهني المستمر بعد استيفاء المتطلبات: إكمال المحتوى وحضور الجلسات، واجتياز الاختبار بنسبة النجاح المعلنة، وتعبئة نموذج التقييم. ولا تظهر الساعات ولا رقم الاعتماد إلا بعد صدور اعتماد الهيئة للنشاط.',
              'CPD hours are credited after the requirements are met: content completion and session attendance, passing the assessment at the stated mark, and completing the evaluation. Hours and the accreditation number appear only after the Commission has accredited the activity.',
            )}
          </p>
          <Link to="/cpd" className="shrink-0 rounded-full bg-gold px-5 py-2.5 text-[13.5px] font-bold text-navy no-underline">
            {tx('صفحة التعليم المستمر', 'The CPD page')}
          </Link>
        </div>
      </div>
    </div>
  )
}
