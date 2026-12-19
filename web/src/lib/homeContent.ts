// Homepage copy that is also published to search and AI engines (FAQPage
// structured data, the prerendered HTML and llms.txt). Plain data, no React,
// so the build-time prerender can import it too.

export type QA = { ar: [string, string]; en: [string, string] }

/** FAQ shown on the homepage. The first four define the company itself, so an
 * answer engine asked "what is Pioneers / الرواد" can quote the site directly. */
export const FAQ: QA[] = [
  {
    ar: [
      'ما هي الرواد الاستشارية للتدريب والأبحاث؟',
      'شركة سعودية مرخّصة من وزارة الاستثمار ومقرها جدة، تعمل باسم «Pioneers Consulting for Training and Research»، وتقدّم التدريب والإشراف والاستشارات في البحث العلمي والصحي للأفراد والمؤسسات: من صياغة السؤال البحثي وكتابة الخطة والمنهجية، إلى التحليل الإحصائي والكتابة العلمية والنشر.',
    ],
    en: [
      'What is Pioneers Consulting for Training and Research?',
      'A Saudi company licensed by the Ministry of Investment and based in Jeddah (Arabic name: الرواد الاستشارية للتدريب والأبحاث). It provides training, mentorship and consulting in scientific and health research for individuals and institutions — from framing the research question, proposal and methodology to statistical analysis, scientific writing and publishing.',
    ],
  },
  {
    ar: [
      'ما الخدمات البحثية التي تقدّمونها؟',
      'تحويل فكرتك إلى خطة بحث (بروبوزال) متكاملة مع التدريب عليها، وتحليل بيانات البحث إحصائيًا بـ SPSS أو R مع شرح النتائج، وباقة تجمع الخطة والتحليل، وتجهيز سجلات الدراسات السريرية وتسجيلها في ClinicalTrials.gov، إلى جانب دورات وبرامج تدريبية وإشراف فردي مباشر. تجد التفاصيل في صفحة الخدمات.',
    ],
    en: [
      'Which research services do you offer?',
      'Turning your idea into a complete research proposal with training, statistical analysis of your research data in SPSS or R with the results explained, a package combining both, and preparing and registering clinical-study records on ClinicalTrials.gov — plus training courses, programs and one-to-one supervision. Details are on the Services page.',
    ],
  },
  {
    ar: [
      'هل تعملون مع المستشفيات والجامعات والجهات؟',
      'نعم. نقدّم للمستشفيات ومراكز البحث الطبي والجامعات ومراكز التدريب والجهات الحكومية برامج تدريب داخلي ومخصّصة واستشارات بحثية مؤسسية، حضوريًا في مقر الجهة أو عن بُعد، بعرض سعر رسمي باسم الجهة.',
    ],
    en: [
      'Do you work with hospitals, universities and organizations?',
      'Yes. Hospitals, medical research centers, universities, training centers and government bodies get in-house and custom training programs and institutional research consulting — on-site or remote, with a formal quote in the organization’s name.',
    ],
  },
  {
    ar: [
      'هل يمكنني الاستفادة من خدماتكم من أي مدينة أو دولة؟',
      'نعم. الدورات والخدمات تُقدَّم عبر منصتنا الإلكترونية، وتتابع طلبك وتتواصل مع المختص من لوحتك، فيمكنك العمل معنا من أي مكان. وبرامج المؤسسات متاحة حضوريًا أو عن بُعد.',
    ],
    en: [
      'Can I use your services from any city or country?',
      'Yes. Courses and services are delivered through our online platform, where you track your request and talk to your specialist from your dashboard, so you can work with us from anywhere. Programs for organizations are available on-site or remotely.',
    ],
  },
  { ar: ['لماذا لا تظهر الأسعار على الموقع؟', 'لأن كل طلب يختلف في حجمه وتخصصه وموعد تسليمه. أرسل تفاصيل طلبك عبر «اطلب عرض سعر» أو واتساب، ونرسل لك عرضًا مفصّلًا يناسب عملك تحديدًا.'], en: ['Why aren’t prices shown?', 'Every request differs in size, field and deadline. Send your details via “Get a quote” or WhatsApp and we’ll send a quote tailored to your work.'] },
  { ar: ['هل بياناتي وبحثي في أمان؟', 'نعم. نتعامل مع ملفاتك وبياناتك بسرية تامة، ولا نشاركها مع أي طرف خارج فريق العمل المكلّف بطلبك، وفق سياسة الخصوصية ونظام حماية البيانات الشخصية.'], en: ['Is my data safe?', 'Yes. Your files and data are handled confidentially and shared only with the team working on your request, per our Privacy Policy and the PDPL.'] },
  { ar: ['كم يستغرق تنفيذ الطلب؟', 'يعتمد على نوع الخدمة وحجمها. نتفق معك على خطة زمنية واضحة قبل البدء، ونلتزم بها ما دامت المواد المطلوبة منك تصلنا في وقتها.'], en: ['How long does it take?', 'It depends on the service and scope. We agree a clear timeline before starting and keep to it as long as the materials we need from you arrive on time.'] },
  { ar: ['هل يمكن طلب تعديلات؟', 'نعم، التعديلات ضمن نطاق الطلب المتفق عليه متاحة خلال المدة المحددة في الشروط. أي متطلبات جديدة خارج النطاق تُسعَّر بعرض منفصل.'], en: ['Can I request revisions?', 'Yes — revisions within the agreed scope are available for the period set in our Terms. New requirements outside the scope are quoted separately.'] },
  { ar: ['هل الخدمة تتعارض مع النزاهة الأكاديمية؟', 'خدماتنا تدريبية وإرشادية واستشارية: نشرح ونوجّه ونراجع ونحلّل معك. وتبقى مسؤولية الالتزام بأنظمة جامعتك وطريقة استخدامك للمخرجات عليك.'], en: ['Does this conflict with academic integrity?', 'Our services are training, mentoring and consulting: we explain, guide, review and analyse with you. You remain responsible for following your institution’s rules and how you use the outputs.'] },
  { ar: ['ما طرق الدفع؟ وهل يمكن الاسترجاع؟', 'يتم الدفع إلكترونيًا أو بالتحويل البنكي بعد قبول عرض السعر. ولأن خدماتنا مخصّصة لكل عميل وتبدأ فور الدفع، فلا يوجد استرجاع بعد الدفع — التفاصيل في سياسة الاسترجاع.'], en: ['How do I pay? Are refunds possible?', 'Payment is online or by bank transfer after you accept the quote. Because services are customised and start upon payment, there are no refunds after payment — see our Refund Policy.'] },
  { ar: ['هل تقدّمون شهادات للدورات؟', 'نعم، تحصل على شهادة إتمام لكل دورة، ويمكن لأي جهة التحقق منها عبر رابط التحقق على موقعنا.'], en: ['Do courses include certificates?', 'Yes, you receive a completion certificate that anyone can verify through the verification link on our site.'] },
]

/** "How it works" steps (homepage and About). */
export const HOW_STEPS: { ar: [string, string]; en: [string, string] }[] = [
  { ar: ['أرسل طلبك', 'اختر الخدمة وأخبرنا بتخصصك ومرحلتك وموعد تسليمك.'], en: ['Send your request', 'Pick a service and tell us your field, stage and deadline.'] },
  { ar: ['استلم عرض السعر', 'نراجع طلبك ونرسل لك عرضًا مفصّلًا وخطة زمنية خلال وقت قصير.'], en: ['Get your quote', 'We review it and send a tailored quote and timeline quickly.'] },
  { ar: ['نبدأ العمل معك', 'يتابعك مختص خطوة بخطوة، وتتابع تقدّم طلبك من لوحتك.'], en: ['We start together', 'A specialist works with you step by step; track progress in your dashboard.'] },
  { ar: ['استلم وراجع', 'تستلم العمل في الموعد المتفق عليه مع شرح، وتطلب تعديلاتك ضمن النطاق.'], en: ['Receive & review', 'Get the work on the agreed date with explanations, and request in-scope revisions.'] },
]

/** FAQPage structured data for a language. */
export function faqJsonLd(lang: 'ar' | 'en') {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f[lang][0], acceptedAnswer: { '@type': 'Answer', text: f[lang][1] } })),
  }
}
