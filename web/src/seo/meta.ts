// Title and meta description for every static public route, in both
// languages. One source for the pages (useDocumentMeta / SeoSync) and for the
// build-time prerender, so the HTML a crawler downloads and the page the app
// renders always say the same thing. Kept small: it ships in the main bundle.
// Detail pages (/service/:slug, /course/:id, /article/:id) build theirs from
// their own data.

export type PageMeta = { title: string; description: string }
type Bilingual = { ar: PageMeta; en: PageMeta }

const AR = 'الرواد الاستشارية للتدريب والأبحاث'
const EN = 'Pioneers Consulting for Training and Research'

const m = (arTitle: string, arDesc: string, enTitle: string, enDesc: string): Bilingual => ({
  ar: { title: arTitle, description: arDesc },
  en: { title: enTitle, description: enDesc },
})

export const PAGE_META: Record<string, Bilingual> = {
  '/': m(
    `${AR} | تدريب واستشارات في البحث العلمي والصحي`,
    'تدريب وإشراف واستشارات في البحث العلمي والصحي: خطة البحث والمنهجية، التحليل الإحصائي SPSS وR، مساعدة رسائل الماجستير والدكتوراه، والنشر في المجلات المحكمة. شركة سعودية مرخّصة في جدة.',
    `${EN} | Research training & consulting`,
    'Research training, mentorship and consulting: proposals and methodology, SPSS and R statistical analysis, thesis support and publishing in peer-reviewed journals. A licensed Saudi company in Jeddah.',
  ),
  '/about': m(
    `من نحن | ${AR}`,
    `تعرّف على ${AR}: رؤيتنا ورسالتنا وقيمنا، وفريق المختصين، وبياناتنا الرسمية كشركة سعودية مرخّصة من وزارة الاستثمار ومقرها جدة.`,
    `About us | ${EN}`,
    `About ${EN}: our vision, mission and values, our specialists, and our official details as a MISA-licensed Saudi company based in Jeddah.`,
  ),
  '/services': m(
    `استشارات وخدمات البحث العلمي — تحليل إحصائي SPSS وخطة بحث ونشر | ${AR}`,
    'خدمات واستشارات بحثية متخصصة: مستشار بحث علمي، مساعدة رسائل الماجستير والدكتوراه، كتابة خطة البحث والمنهجية، التحليل الإحصائي SPSS، الإطار النظري والدراسات السابقة، والنشر في المجلات المحكمة وسكوبس.',
    `Research consulting services — SPSS analysis, proposals & publishing | ${EN}`,
    'Specialised research services: research consulting, master’s and PhD thesis support, proposal and methodology writing, SPSS statistical analysis, literature reviews, and publishing in peer-reviewed and Scopus journals.',
  ),
  '/courses': m(
    `الدورات والبرامج التدريبية في البحث العلمي | ${AR}`,
    'دورات وبرامج تدريبية متخصصة في منهجية البحث العلمي والصحي: من صياغة السؤال البحثي والتحليل الإحصائي حتى الكتابة العلمية والنشر، مع شهادات إتمام قابلة للتحقق.',
    `Research training courses & programs | ${EN}`,
    'Specialised courses and programs in scientific and health research methodology — from the research question and statistical analysis to scientific writing and publishing, with verifiable certificates.',
  ),
  '/articles': m(
    `مقالات البحث العلمي | ${AR}`,
    `مقالات عملية في منهجية البحث العلمي والتحليل الإحصائي والكتابة العلمية والنشر في المجلات المحكمة، يكتبها مختصون في ${AR}.`,
    `Research articles | ${EN}`,
    `Practical articles on research methodology, statistical analysis, scientific writing and publishing in peer-reviewed journals, written by specialists at ${EN}.`,
  ),
  '/institutions': m(
    `برامج البحث العلمي للمؤسسات والجهات الصحية | ${AR}`,
    'برامج تدريب واستشارات في البحث العلمي الصحي مصمّمة للمستشفيات ومراكز الأبحاث والجامعات ومراكز التدريب والجهات الحكومية في المملكة، حضوريًا أو عن بُعد.',
    `Research programs for organizations & health institutions | ${EN}`,
    'Health-research training and consulting programs designed for hospitals, research centers, universities, training centers and government bodies in Saudi Arabia — on-site or remote.',
  ),
  '/contact': m(
    `تواصل معنا | ${AR}`,
    `تواصل مع فريق ${AR} عبر النموذج أو البريد support@pioneersresearch.com — نجيب عن استفساراتك حول الدورات والخدمات البحثية وبرامج المؤسسات.`,
    `Contact us | ${EN}`,
    `Contact the ${EN} team via the form or support@pioneersresearch.com — questions about courses, research services and programs for organizations.`,
  ),
  '/quote': m(
    `اطلب عرض سعر لخدمتك البحثية | ${AR}`,
    `أرسل تفاصيل طلبك البحثي — التخصص والمرحلة وموعد التسليم — واستلم عرض سعر وخطة زمنية مفصّلة من ${AR}.`,
    `Request a quote | ${EN}`,
    `Send your research request — field, stage and deadline — and receive a detailed quote and timeline from ${EN}.`,
  ),
  '/book': m(
    `احجز موعد استشارة بحثية | ${AR}`,
    `اختر اليوم والوقت المناسبين واحجز اجتماع فيديو لمدة 30 دقيقة مع ${AR}، من الأحد إلى الخميس.`,
    `Book a research consultation | ${EN}`,
    `Pick a day and time and book a 30-minute video meeting with ${EN}, Sunday to Thursday.`,
  ),
  '/cpd': m(
    `التعليم الطبي المستمر (CPD) | ${AR}`,
    'إدارة التطوير المهني المستمر في الرواد: الرسالة، والهيكل التنظيمي، واللجنة العلمية، وآلية تخطيط الأنشطة وتقييمها والتحقق من الحضور.',
    `Continuing Professional Development (CPD) | ${EN}`,
    `CPD at ${EN}: mission, structure, scientific committee, and how activities are planned, evaluated and attendance verified.`,
  ),
  '/cpd/forms': m(
    `نماذج التقييم والإفصاح والحضور | ${AR}`,
    'النماذج المستخدمة في أنشطة التعليم المستمر: تقييم النشاط، وتقييم المتحدث، والإفصاح وتضارب المصالح، وسجل الحضور، والاختبار.',
    `CPD forms | ${EN}`,
    'Forms used in CPD activities: activity evaluation, speaker evaluation, disclosure and conflict of interest, attendance record and assessment.',
  ),
  '/cpd/guide': m(
    `دليل المستخدم حسب الدور | ${AR}`,
    'دليل استخدام المنصة للمنسق والمدرّب والمتدرّب خطوة بخطوة، مع روابط مباشرة لكل خاصية على النشاط التجريبي.',
    `Role user guide | ${EN}`,
    'Step-by-step platform guide for the coordinator, trainer and learner, with direct links to every feature on the demo activity.',
  ),
  '/verify': m(
    `التحقق من الشهادات | ${AR}`,
    `تحقّق من صحة شهادة صادرة عن ${AR} برقم الشهادة أو عبر رمز QR المطبوع عليها.`,
    `Verify a certificate | ${EN}`,
    `Check that a certificate issued by ${EN} is genuine, by its number or its QR code.`,
  ),
  '/terms': m(
    `الشروط والأحكام | ${AR}`,
    `الشروط والأحكام التي تحكم استخدام منصة ${AR} وخدماتها ودوراتها، وحقوق العميل والتزاماته.`,
    `Terms & Conditions | ${EN}`,
    `The terms that govern use of the ${EN} platform, its services and courses, and the client’s rights and obligations.`,
  ),
  '/privacy': m(
    `سياسة الخصوصية | ${AR}`,
    `كيف تجمع ${AR} بياناتك الشخصية وتستخدمها وتحميها وفق نظام حماية البيانات الشخصية في المملكة العربية السعودية.`,
    `Privacy Policy | ${EN}`,
    `How ${EN} collects, uses and protects your personal data under Saudi Arabia’s Personal Data Protection Law (PDPL).`,
  ),
  '/refund': m(
    `سياسة الإلغاء وعدم الاسترداد | ${AR}`,
    `سياسة الإلغاء وعدم الاسترداد لخدمات ودورات ${AR}: المبالغ المدفوعة لا تُسترد إلا فيما يوجبه النظام، مع أحكام الإلغاء والشكاوى.`,
    `Cancellation & No-Refund Policy | ${EN}`,
    `Cancellation and no-refund policy for ${EN} services and courses: payments are non-refundable except where the law requires otherwise.`,
  ),
  '/disclosure-policy': m(
    `سياسة الإفصاح وتضارب المصالح والرعاية التجارية | ${AR}`,
    'سياسة الإفصاح عن العلاقات المالية وإدارة تضارب المصالح والرعاية التجارية في أنشطة التعليم المستمر لضمان استقلال المحتوى العلمي.',
    `Disclosure & Conflict of Interest Policy | ${EN}`,
    'Policy on disclosing financial relationships, managing conflicts of interest and commercial support in CPD activities, keeping scientific content independent.',
  ),
  '/consultant-agreement': m(
    `اتفاقية المدرّب | ${AR}`,
    `اتفاقية التعاون بين ${AR} والمدرّبين والمستشارين: النطاق والالتزامات والسرية والملكية الفكرية والمستحقات.`,
    `Trainer agreement | ${EN}`,
    `The collaboration agreement between ${EN} and its trainers and consultants: scope, obligations, confidentiality, IP and payments.`,
  ),
  '/login': m(
    `تسجيل الدخول | ${AR}`,
    `سجّل الدخول إلى حسابك في منصة ${AR} لمتابعة دوراتك وطلباتك البحثية وشهاداتك.`,
    `Log in | ${EN}`,
    `Log in to your ${EN} account to follow your courses, research requests and certificates.`,
  ),
  '/register': m(
    `إنشاء حساب | ${AR}`,
    `أنشئ حسابك في ${AR} للتسجيل في الدورات وطلب الخدمات البحثية ومتابعتها من لوحتك.`,
    `Create an account | ${EN}`,
    `Create your ${EN} account to enrol in courses and request and track research services from your dashboard.`,
  ),
  '/teacher-apply': m(
    `انضم إلينا مدرّبًا أو مستشارًا | ${AR}`,
    `قدّم طلب الانضمام إلى فريق المدرّبين والمستشارين في ${AR} إذا كنت مختصًا في البحث العلمي أو الإحصاء أو النشر.`,
    `Apply as a trainer | ${EN}`,
    `Apply to join the ${EN} team of trainers and consultants if you specialise in research, statistics or publishing.`,
  ),
  '/register-institution': m(
    `تسجيل جهة أو مؤسسة | ${AR}`,
    `سجّل جهتك في منصة ${AR} لإدارة تدريب منسوبيكم وطلب الاستشارات البحثية المؤسسية ومتابعة التقارير.`,
    `Register your organization | ${EN}`,
    `Register your organization on ${EN} to manage staff training, request institutional research consulting and follow reports.`,
  ),
}

/** "<name> | <brand>" for a detail page (service, course, article), switching
 * to the short brand when the full one would push the title well past what
 * search results display (~60-70 characters). */
export function titleWithBrand(name: string, lang: 'ar' | 'en' = 'ar'): string {
  const full = lang === 'ar' ? AR : EN
  if (name.length + full.length + 3 <= 70) return `${name} | ${full}`
  const short = lang === 'ar' ? 'الرواد' : 'Pioneers'
  const cut = name.length > 80 ? name.slice(0, 79).replace(/\s+\S*$/, '') + '…' : name
  return `${cut} | ${short}`
}

/** Normalised path: no query/hash, no trailing slash (except "/"). */
export function normPath(pathname: string): string {
  return pathname.replace(/[?#].*$/, '').replace(/\/+$/, '') || '/'
}

export function staticMetaFor(pathname: string, lang: 'ar' | 'en'): PageMeta | null {
  return PAGE_META[normPath(pathname)]?.[lang] ?? null
}
