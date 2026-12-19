// Copy of the /institutions page, as plain data so the build-time prerender
// (search and AI crawlers) publishes exactly what the page shows.

type Pair = { ar: [string, string]; en: [string, string] }
export type IconPair = Pair & { icon: string }

export const INST_AUDIENCES: IconPair[] = [
  { icon: 'hospital', ar: ['المستشفيات ومراكز البحث الطبي', 'رفع كفاءة الأطباء والممارسين الصحيين في إجراء الأبحاث ونشرها.'], en: ['Hospitals & medical research centers', 'Build clinicians’ capacity to run and publish research.'] },
  { icon: 'graduation', ar: ['الجامعات والكليات الصحية', 'دعم طلاب الدراسات العليا وأعضاء هيئة التدريس في مشاريعهم البحثية.'], en: ['Universities & health colleges', 'Support graduate students and faculty in their research projects.'] },
  { icon: 'building', ar: ['مراكز التدريب', 'برامج بحثية جاهزة يقدّمها المركز لمتدربيه بالشراكة معنا.'], en: ['Training centers', 'Ready-made research programs your center delivers in partnership with us.'] },
  { icon: 'landmark', ar: ['الجهات الحكومية والشركات', 'استشارات ودراسات وتقارير بحثية حسب احتياج الجهة.'], en: ['Government bodies & companies', 'Research consulting, studies and reports tailored to your needs.'] },
]

export const INST_OFFERINGS: IconPair[] = [
  { icon: 'users', ar: ['تدريب داخلي لمنسوبيكم', 'ورش وبرامج تدريبية تُقدَّم حضوريًا في مقر جهتكم أو عن بُعد، بمحتوى وجدول يناسب فريقكم.'], en: ['In-house training for your staff', 'Workshops and programs delivered on-site or remotely, with content and schedule fitted to your team.'] },
  { icon: 'layers', ar: ['برامج مخصّصة', 'نصمّم البرنامج من الصفر حسب مستوى المتدربين وأهداف الجهة ومخرجاتها المطلوبة.'], en: ['Custom programs', 'Built from scratch around your trainees’ level, your goals and the outcomes you need.'] },
  { icon: 'link', ar: ['شراكة مع مراكز التدريب', 'نوفّر المحتوى والمدرّبين، ويقدّم المركز البرنامج تحت مظلته لمتدربيه.'], en: ['Training-center partnership', 'We provide content and trainers; your center offers the program to its trainees under its own umbrella.'] },
  { icon: 'chart', ar: ['استشارات بحثية مؤسسية', 'مراجعة المقترحات، والتحليل الإحصائي، ودعم النشر العلمي لفرق البحث لديكم.'], en: ['Institutional research consulting', 'Proposal review, statistical analysis and publication support for your research teams.'] },
]

export const INST_HEALTH_TOPICS: { ar: string[]; en: string[] } = {
  ar: [
    'منهجية البحث السريري وأنواع الدراسات (Cohort / RCT / Case-control)',
    'الإحصاء الحيوي وتحليل البيانات (SPSS / R)',
    'المراجعات المنهجية والتحليل التجميعي (Systematic Review / Meta-analysis)',
    'أخلاقيات البحث ولجان المراجعة المؤسسية (IRB)',
    'الممارسة السريرية الجيدة (GCP)',
    'كتابة الأوراق العلمية والنشر في المجلات المحكّمة',
    'كتابة المقترحات البحثية وطلبات المنح',
    'تحويل الأسئلة السريرية إلى مشاريع بحثية قابلة للتنفيذ',
  ],
  en: [
    'Clinical research methodology & study designs (Cohort / RCT / Case-control)',
    'Biostatistics & data analysis (SPSS / R)',
    'Systematic reviews & meta-analysis',
    'Research ethics & Institutional Review Boards (IRB)',
    'Good Clinical Practice (GCP)',
    'Scientific writing & publishing in peer-reviewed journals',
    'Research proposals & grant writing',
    'Turning clinical questions into feasible research projects',
  ],
}

export const INST_HEALTH_NOTES: Pair[] = [
  { ar: ['ساعات التعليم المستمر', 'نُنسّق مع قسم التعليم الطبي لديكم لاحتساب ساعات التعليم المستمر للبرنامج.'], en: ['CME / CPD hours', 'We coordinate with your medical-education department to have the program counted for CME/CPD hours.'] },
  { ar: ['السرية وحماية البيانات', 'التدريب على بيانات افتراضية دون أي بيانات مرضى، مع استعدادنا لتوقيع اتفاقية عدم إفصاح.'], en: ['Confidentiality & data protection', 'Training uses simulated data — never patient records — and we are ready to sign an NDA.'] },
  { ar: ['حضوري داخل المنشأة', 'نقدّم البرامج داخل منشأتكم وفق أنظمة الدخول والتصاريح المعتمدة لديكم.'], en: ['On-site delivery', 'Programs delivered inside your facility, following your access and permit procedures.'] },
]

export const INST_STEPS: Pair[] = [
  { ar: ['الطلب', 'ترسلون احتياجكم عبر نموذج عرض السعر أو واتساب.'], en: ['Request', 'Send your needs via the quote form or WhatsApp.'] },
  { ar: ['اجتماع تعريفي', 'نجتمع مع فريقكم لفهم الأهداف ومستوى المتدربين.'], en: ['Discovery meeting', 'We meet your team to understand goals and trainee level.'] },
  { ar: ['عرض فني ومالي', 'نرسل محاور البرنامج والجدول وعرض السعر الرسمي.'], en: ['Proposal & quote', 'We send the program outline, schedule and an official quote.'] },
  { ar: ['التنفيذ والتقرير', 'ننفّذ البرنامج ونسلّم الشهادات وتقريرًا ختاميًا بالمخرجات.'], en: ['Delivery & report', 'We deliver, issue certificates and hand over a final outcomes report.'] },
]
