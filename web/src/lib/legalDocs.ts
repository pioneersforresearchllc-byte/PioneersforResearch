/**
 * The legal documents (Terms, Privacy, Refund) as plain data, kept apart from
 * the page so their exact text can be fingerprinted (legalDocsHash in legal.ts):
 * every recorded acceptance stores that hash, proving which text was shown.
 * Any edit here changes the hash — bump TERMS_VERSION for material changes.
 */
export interface Section {
  h: string
  p: string[]
}
export interface Doc {
  title: string
  intro: string
  sections: Section[]
}
export type Lang = 'ar' | 'en'

export const EMAIL = 'support@pioneersresearch.com'

export const COMPANY_AR =
  'شركة بايونيرز هيلث ريسيرتش كونسالتينج (ذات مسؤولية محدودة)، شركة سعودية مرخّصة من وزارة الاستثمار برقم 24926274626، ومقيدة في السجل التجاري بالرقم الوطني الموحّد 7055175363، الرقم الضريبي 3150160068، ومقرها جدة — العنوان الوطني (الرمز المختصر) JHJA8230، وتقدّم خدماتها باسم «الرواد الاستشارية للتدريب والأبحاث / Pioneers Consulting for Training and Research».'
export const COMPANY_EN =
  'Pioneers Health Research Consulting Company (a limited liability company), a Saudi company licensed by the Ministry of Investment (MISA) under No. 24926274626, entered in the Commercial Register under Unified National No. 7055175363, Tax No. 3150160068, based in Jeddah — National Address (short code) JHJA8230, providing its services as “Pioneers Consulting for Training and Research”.'

// ── Terms & Conditions ────────────────────────────────────────────────────
export const TERMS: Record<Lang, Doc> = {
  ar: {
    title: 'الشروط والأحكام',
    intro:
      'تحكم هذه الشروط والأحكام («الشروط») استخدامك لمنصة pioneersresearch.com وكل ما نقدّمه من خلالها أو من خلال قنوات التواصل المرتبطة بها (مثل واتساب والبريد الإلكتروني). باستخدامك المنصة أو إنشاء حساب أو طلب أي خدمة أو دفع أي مبلغ، فإنك تقرّ بأنك قرأت هذه الشروط وفهمتها ووافقت عليها موافقةً ملزمة، وهي تشكّل مع سياسة الخصوصية وسياسة الإلغاء وعدم الاسترداد الاتفاقَ الكامل بينك وبيننا.',
    sections: [
      {
        h: 'مزوّد الخدمة والصفة القانونية',
        p: [
          `تُقدَّم المنصة وخدماتها من قِبل ${COMPANY_AR} ويُشار إليها في هذه الشروط بـ«الشركة» أو «نحن».`,
          'الشركة شخصية اعتبارية مستقلة ذات مسؤولية محدودة، تمارس نشاطها بموجب الترخيص الصادر لها من وزارة الاستثمار ووفق أنظمة المملكة العربية السعودية. ويُبرم كل تعاقد أو التزام ناشئ عن المنصة أو خدماتها مع الشركة بصفتها الاعتبارية وحدها، وتقتصر مسؤوليتها على ذمتها المالية المستقلة.',
          'لا تنشأ عن هذه الشروط أو عن أي خدمة أو تعامل أي مسؤولية شخصية على الشريك أو المدير أو الموظفين أو المدرّبين أو المتعاونين مع الشركة، ولا يجوز توجيه أي مطالبة إليهم بصفتهم الشخصية، وذلك كله في حدود ما يسمح به النظام.',
        ],
      },
      {
        h: 'التعريفات',
        p: [
          '«المنصة»: الموقع الإلكتروني pioneersresearch.com وتطبيقه وما يرتبط بهما. «العميل» أو «أنت»: كل من يستخدم المنصة أو ينشئ حسابًا أو يطلب خدمة أو يدفع مقابلها، فردًا كان أو جهة. «الخدمات»: الدورات التدريبية والإشراف والاستشارات البحثية والإحصائية والمراجعة والجلسات والورش المباشرة والبرامج المؤسسية وأي خدمة أخرى نقدّمها. «المخرجات»: ما نسلّمه من ملفات أو تقارير أو تحليلات أو ملاحظات أو مواد. «عرض السعر»: العرض الذي نصدره ويحدد نطاق العمل وسعره ومدته وشروطه الخاصة.',
          '«الجهة»: أي منشأة أو مؤسسة تتعاقد معنا لصالح منسوبيها، مثل المستشفيات ومراكز الأبحاث والجامعات ومراكز التدريب والجهات الحكومية والشركات. «المتدرب»: كل شخص يُسجَّل في برنامج تعاقدت عليه جهة. «الباقات»: نماذج البرامج المعروضة في صفحة «للمؤسسات».',
        ],
      },
      {
        h: 'قبول الشروط إلكترونيًا',
        p: [
          'يُعدّ تسجيلك في المنصة، أو ضغطك على زر الموافقة، أو إرسالك طلبًا، أو قبولك عرض سعر عبر أي قناة، أو قيامك بالدفع، قبولًا إلكترونيًا صريحًا لهذه الشروط له الحجية النظامية ذاتها للتوقيع الخطي وفق نظام التعاملات الإلكترونية.',
          'وقبل كل عملية دفع عبر المنصة يُطلب منك تأكيد مستقل، بتحديد مربع غير محدد مسبقًا، بالموافقة على سياسة الإلغاء وعدم الاسترداد وعلى بدء الخدمة فورًا، ويُسجَّل هذا التأكيد مع تاريخه ووقته، ولا تبدأ عملية الدفع من دونه. ويُبرم العقد وينشأ الالتزام بالدفع بالضغط على زر الدفع بعد ذلك.',
        ],
      },
      {
        h: 'الأهلية والحساب',
        p: [
          'يجب ألا يقل عمرك عن 18 عامًا. ومن هو دون ذلك لا يجوز له إنشاء حساب أو التعاقد إلا عن طريق وليّ أمره، الذي يوافق على هذه الشروط نيابةً عنه ويكون مسؤولًا عن الاستخدام والدفع.',
          'تلتزم بتقديم بيانات صحيحة وكاملة وتحديثها، وأنت وحدك المسؤول عن سرية بيانات دخولك وعن كل ما يتم من خلال حسابك. يُمنع مشاركة الحساب أو بيعه أو نقله.',
          'يحق لنا الاعتذار عن أي تسجيل أو طلب قبل قبوله. ولا نعلّق حسابًا قائمًا أو نغلقه إلا لسبب مشروع، وفق بند «التعليق والإنهاء».',
        ],
      },
      {
        h: 'طبيعة الخدمات والنزاهة الأكاديمية',
        p: [
          'خدماتنا ذات طبيعة تعليمية وتدريبية وإرشادية واستشارية، تهدف إلى تطوير مهاراتك البحثية ومساعدتك على فهم المنهجية والتحليل وتحسين عملك. والمخرجات نماذج ومواد مرجعية وتعليمية لاستخدامك الشخصي.',
          'أنت وحدك المسؤول عن طريقة استخدامك للمخرجات، وعن التزامك بأنظمة وسياسات جامعتك أو جهتك العلمية أو جهة النشر، بما في ذلك سياسات النزاهة الأكاديمية والانتحال والإفصاح عن المساعدة. ولا تتحمل الشركة أي مسؤولية عن أي إجراء أو قرار أو جزاء تتخذه أي جهة بحقك.',
          'لا نضمن الحصول على درجة أو تقدير معين، ولا قبول مقترح أو رسالة أو بحث، ولا موافقة مشرف أو لجنة، ولا قبول النشر في أي مجلة؛ فهذه قرارات تعود لجهات مستقلة عنا.',
          'يحق لنا رفض أو إيقاف أي طلب نرى أنه يخالف الأنظمة أو أخلاقيات البحث العلمي، مع إشعار العميل بالسبب.',
          'الدورات والمحتوى التعليمي والخدمات البحثية ذات طابع تعليمي وبحثي، ولا تُعدّ استشارة طبية أو تشخيصًا أو علاجًا لأي مريض، ولا يجوز الاعتماد عليها في اتخاذ قرارات سريرية، ما لم يُتفق على خلاف ذلك بعقد مكتوب مستقل مع جهة صحية.',
        ],
      },
      {
        h: 'الطلبات وعروض الأسعار',
        p: [
          'تُسعَّر الخدمات البحثية بحسب كل طلب وحجمه وتخصصه ومدته، ونرسل لك عرض سعر يحدد نطاق العمل والسعر والمدة التقريبية. وتُعرض أسعار الدورات بالريال السعودي في صفحاتها.',
          'عرض السعر صالح لمدة 7 أيام من تاريخ إرساله ما لم يُذكر خلاف ذلك، ويحق لنا تعديله أو سحبه قبل الدفع.',
          'يقتصر التزامنا على النطاق المحدد في عرض السعر فقط. وأي إضافة أو تغيير في المتطلبات أو العنوان أو المنهجية أو البيانات بعد الموافقة — بما في ذلك التغييرات التي يطلبها مشرفك أو لجنتك — تُعدّ عملًا إضافيًا يُسعَّر بعرض مستقل.',
          'إذا أخطأت في بيانات طلبك فأبلغنا خلال 24 ساعة من إرساله لنصححه، ما لم تكن قد استفدت من الخدمة. وإذا وقع منا خطأ غير مقصود في السعر أو الوصف أبلغناك به فور علمنا وقبل بدء الخدمة، ولك حينها الاستمرار بعد التصحيح أو الفسخ واسترداد ما دفعته.',
        ],
      },
      {
        h: 'الدفع',
        p: [
          'تُدفع الدورات والجلسات كاملةً مقدمًا. أما الخدمات البحثية والاستشارية فتُدفع على مرحلتين يحددهما عرض السعر: دفعة أولى قبل بدء العمل، والمبلغ المتبقي عند اكتمال العمل وقبل التسليم النهائي، وتصدر لكل مرحلة فاتورة مستقلة بقيمتها. والدفعة الأولى جزء من الثمن، وليست عربونًا يمنح حق العدول. ويجوز أن ينص عرض السعر أو العقد على دفع المبلغ كاملًا مقدمًا أو على جدول دفعات آخر مرتبط بمراحل العمل. ولا نبدأ أي مرحلة إلا بعد تأكيد استلام دفعتها.',
          'جميع الأسعار والمبالغ بالريال السعودي ما لم يُذكر خلاف ذلك. وعند تأخر سداد أي دفعة مستحقة يحق للشركة إيقاف الخدمة أو الوصول إلى المحتوى حتى السداد، دون فرض أي فوائد تأخير، ومع احتفاظها بحقها في المطالبة بالمبلغ.',
          'يتم الدفع عبر بوابة دفع إلكتروني مرخّصة من البنك المركزي السعودي ببطاقات مدى أو بالتحويل البنكي إلى حساب الشركة. ولا نخزّن بيانات بطاقتك؛ إذ تعالجها بوابة الدفع مباشرة. ولا نضيف على العميل أي رسوم مقابل الدفع الإلكتروني.',
          'يتحمّل العميل أي رسوم تحويل أو رسوم بنكية من جهته. وتُصدر الشركة فاتورة بكل عملية.',
          'الشركة غير مسجّلة حاليًا في ضريبة القيمة المضافة لعدم بلوغها حد التسجيل الإلزامي، وعند وجوب التسجيل نظامًا ستُضاف الضريبة وتُوضَّح في عروض الأسعار والفواتير.',
        ],
      },
      {
        h: 'التنفيذ والتسليم',
        p: [
          'تبدأ مدة التنفيذ من تاريخ تأكيد الدفع واستلامنا جميع المواد والبيانات والمعلومات اللازمة منك، أيهما أبعد. وأي تأخير منك في تزويدنا بها أو في الرد علينا يمدّد مدة التسليم بالقدر نفسه. والموعد المحدد في عرض السعر أو في صفحة الدورة هو موعد التنفيذ المتفق عليه، ونبلغك بأي تأخير متوقع من جهتنا.',
          'يتم التسليم إلكترونيًا عبر المنصة أو البريد الإلكتروني أو واتساب، ويُعدّ التسليم تامًا بمجرد إرسال المخرجات إليك. لا توجد منتجات مادية أو شحن.',
          'لديك 7 أيام من التسليم لإبلاغنا كتابيًا بأي ملاحظات ضمن النطاق المتفق عليه؛ وبانقضائها دون ملاحظات تُعدّ المخرجات مقبولة، دون أن يمس ذلك حقوقك النظامية عند وجود عيب أو عدم مطابقة لما اتُّفق عليه.',
          'إذا توقف العميل عن التواصل أو عن تزويدنا بما يلزم مدة 30 يومًا متصلة، أشعرناه كتابيًا ومنحناه 7 أيام للرد. فإن لم يرد يحق لنا إغلاق الطلب وتسليم ما أُنجز منه، ولا يُسترد ما دُفع عنه.',
        ],
      },
      {
        h: 'التعديلات',
        p: [
          'تشمل الخدمة جولتين (2) من التعديلات ضمن النطاق المتفق عليه، تُطلب خلال 14 يومًا من التسليم.',
          'لا تُعدّ تعديلًا: المتطلبات الجديدة، أو تغيير العنوان أو الأهداف أو المنهجية أو البيانات، أو أي عمل خارج عرض السعر؛ وتُسعَّر بعرض مستقل.',
        ],
      },
      {
        h: 'الإلغاء وعدم الاسترداد',
        p: [
          'جميع المبالغ المدفوعة نهائية وغير قابلة للاسترداد، إلا في الحالات التي يوجبها النظام والمحصورة في سياسة الإلغاء وعدم الاسترداد، وهي جزء لا يتجزأ من هذه الشروط.',
          'وبموافقتك عند الدفع تطلب بدء الخدمة فورًا، وتقرّ بأن حق الفسخ النظامي ينتهي بمجرد استخدامك الخدمة أو انتفاعك بها.',
        ],
      },
      {
        h: 'التعاقد مع الجهات والمؤسسات',
        p: [
          'تسري هذه الشروط على تعاقدات الجهات، ويُقدَّم ما يرد في عرض السعر المعتمد أو العقد الموقّع عليها عند التعارض، بما في ذلك نطاق البرنامج وجدول الدفعات ومواعيد إعادة الجدولة والمخرجات. وما لم يتناوله عرض السعر أو العقد تحكمه هذه الشروط.',
          'الباقات ومحتواها والتزاماتها المعروضة في صفحة «للمؤسسات» استرشادية لتوضيح نماذج التعاون، والملزم للطرفين هو عرض السعر الرسمي الصادر باسم الجهة بعد اعتمادها له. وتسري أي ميزة واردة في الباقة (كخصم قيمة الورشة التجريبية من برنامج لاحق) وفق شروطها المذكورة فيها.',
          'يُقرّ من يعتمد عرض السعر أو يوقّع العقد نيابة عن الجهة بأنه مفوَّض بذلك نظامًا، وتلتزم الجهة بجميع ما يترتب عليه.',
          'تلتزم الجهة بدقة بيانات منسوبيها التي تزوّدنا بها، وبالحصول على أي موافقات داخلية لازمة، وبإشعار المتدربين بأن بيانات تقدّمهم في البرنامج ستُشارك معها، وبتوفير القاعة والتجهيزات وتصاريح الدخول عند التقديم الحضوري، وبضمان التزام المتدربين بهذه الشروط عند استخدامهم المنصة.',
          'يلتزم كل طرف بسرية المعلومات غير العامة التي يطّلع عليها من الطرف الآخر، ولا يستخدمها إلا لتنفيذ التعاقد، ويستمر هذا الالتزام بعد انتهائه.',
          'يلتزم الطرفان بأنظمة مكافحة الرشوة والفساد، ولا يجوز لأي منهما تقديم أو عرض أي هدية أو منفعة لمنسوبي الطرف الآخر بقصد التأثير على التعاقد أو تنفيذه.',
          'إذا كانت الجهة حكومية وأوجبت أنظمة المشتريات الحكومية أحكامًا إلزامية على التعاقد، فتُطبَّق تلك الأحكام في حدود ما توجبه.',
          'لا تتجاوز المسؤولية الإجمالية للشركة تجاه الجهة المبالغ التي سددتها فعليًا عن البرنامج محل المطالبة، فيما عدا الغش والخطأ الجسيم وما لا يجوز الاتفاق على الإعفاء منه نظامًا.',
        ],
      },
      {
        h: 'الدورات والمحتوى الرقمي والجلسات المباشرة',
        p: [
          'يُمنح المشترك في الدورة ترخيصًا شخصيًا محدودًا غير قابل للنقل للوصول إلى محتواها خلال مدة إتاحتها. ويُمنع تسجيل المحتوى أو نسخه أو مشاركته أو مشاركة رموز الوصول، ويحق لنا إيقاف وصول المخالف، ولا يُسترد ما دفعه.',
          'الجلسات المباشرة تُعقد في مواعيدها المحددة، ولا تُعوَّض الجلسة التي يتغيب عنها العميل. ويمكن للأفراد إعادة جدولة جلسة واحدة إذا أُبلغنا قبل 24 ساعة على الأقل، وفق التوفر. أما برامج الجهات فتخضع لمواعيد إعادة الجدولة المحددة في عرض السعر أو الباقة.',
          'يجوز للشركة تسجيل الجلسات المباشرة لأغراض الجودة وإتاحة التسجيل للمسجلين في البرنامج، مع إشعار المشاركين بذلك. ويُحظر على المشاركين تسجيل الجلسات أو تصويرها أو نشرها دون إذن كتابي من الشركة.',
        ],
      },
      {
        h: 'الشهادات والاعتماد',
        p: [
          'تُصدر الشركة شهادات إتمام إلكترونية قابلة للتحقق عند استيفاء متطلبات البرنامج، ويحق لها إلغاء أي شهادة يثبت الحصول عليها بطريقة غير مشروعة.',
          'شهادات الشركة شهادات إتمام تدريبي صادرة عنها، ولا تُعدّ مؤهلًا أكاديميًا أو درجة علمية أو ترخيصًا مهنيًا، ولا تحمل اعتماد أي جهة حكومية أو مهنية ما لم يُنص على ذلك صراحةً في وصف البرنامج.',
          'احتساب ساعات التعليم الطبي المستمر أو أي اعتماد مهني يخضع لقرار الجهة المختصة (مثل الهيئة السعودية للتخصصات الصحية أو الجهة التي يتبع لها المتدرب)، وتلتزم الشركة بتزويد الجهة بما يلزم من محاور وساعات، دون أن تضمن قبول الاعتماد.',
        ],
      },
      {
        h: 'المدرّبون والمتعاونون',
        p: [
          'يجوز للشركة الاستعانة بمدرّبين مؤهلين لتقديم الخدمات البحثية والاستشارية والدورات والبرامج التدريبية، يعملون معها بصفتهم متعاونين مستقلين، وتبقى الشركة هي المسؤولة أمام العميل عن الخدمة المتعاقد عليها. ولا تمثّل الآراء الشخصية للمدرّبين خارج نطاق الخدمة رأي الشركة.',
          'يلتزم العميل — فردًا كان أو جهة — بعدم التعاقد مباشرة أو عبر طرف آخر مع أي مدرّب تعرّف عليه من خلال الشركة، لتقديم خدمات من الطبيعة ذاتها، طوال مدة التعامل ولمدة اثني عشر (12) شهرًا بعد انتهائه، إلا بموافقة الشركة الكتابية.',
          'تُدفع جميع المبالغ مقابل الخدمات والدورات للشركة وحدها وبفاتورة صادرة باسمها، ولا يجوز للعميل دفع أي مبلغ إلى المدرّب مباشرة أو إلى حساب آخر، ولا يُعتدّ بأي دفعة تتم بالمخالفة لذلك. وتتولى الشركة صرف مستحقات المدرّبين من حسابها البنكي وفق اتفاقها معهم.',
        ],
      },
      {
        h: 'الملكية الفكرية',
        p: [
          'جميع محتويات المنصة وموادها ودوراتها وتصاميمها وعلاماتها التجارية وقوالبها وأساليب عملها مملوكة للشركة أو مرخّصة لها، ومحمية بموجب الأنظمة.',
          'بعد سداد كامل المبلغ، يحصل العميل على حق استخدام المخرجات الخاصة بطلبه لأغراضه الشخصية. وتحتفظ الشركة بحقوقها في أدواتها وقوالبها ومعارفها العامة، ويجوز لها إعادة استخدامها دون أي بيانات تعريفية بالعميل.',
          'يحتفظ العميل بملكية البيانات والمواد التي يزوّدنا بها، ويمنحنا ترخيصًا لاستخدامها بالقدر اللازم لتنفيذ الخدمة.',
        ],
      },
      {
        h: 'السرية',
        p: [
          'نلتزم بالحفاظ على سرية ملفاتك وبياناتك البحثية وعدم إفشائها لأي طرف خارج فريق العمل المكلّف بطلبك، إلا بموافقتك أو بطلب من جهة مختصة نظامًا.',
        ],
      },
      {
        h: 'التزامات العميل والاستخدام المحظور',
        p: [
          'يُحظر استخدام المنصة لأي غرض غير مشروع، أو تقديم بيانات أو مستندات مزوّرة، أو انتهاك حقوق الغير، أو محاولة الاختراق أو تعطيل الأنظمة أو استخلاص البيانات آليًا، أو الإساءة لفريق العمل، أو التحايل على وسائل الدفع، أو تبادل وسائل التواصل مع المختصين أو المستخدمين بقصد التعامل خارج المنصة، أو إعادة بيع خدماتنا أو مخرجاتها لأطراف أخرى دون إذن كتابي.',
          'يجب أن يتم التواصل المتعلق بالطلبات داخل المنصة. وتقرّ بعلمك أن إدارة المنصة تطّلع على المحادثات، وأن أرقام الهواتف والبريد الإلكتروني والروابط الخارجية تُحجب آليًا، وفق ما هو مبيّن في سياسة الخصوصية.',
          'تقرّ بأن المواد والبيانات التي تزوّدنا بها مملوكة لك أو يحق لك استخدامها، وأنك حصلت على أي موافقات أخلاقية لازمة لجمعها.',
        ],
      },
      {
        h: 'المحتوى الذي تنشره والتقييمات',
        p: [
          'أنت مسؤول عن أي محتوى تنشره في المنصة. وعند إرسالك تقييمًا أو رأيًا، فإنك تمنحنا حقًا غير حصري ومجانيًا لنشره على المنصة وحساباتنا مع اسمك الأول، ويحق لنا حذف أي محتوى مخالف.',
        ],
      },
      {
        h: 'برنامج الإحالة',
        p: [
          'لكل مستخدم رابط إحالة خاص. وتُحتسب الإحالة مؤهلة فقط إذا سجّل الشخص المُحال حسابًا جديدًا من الرابط، ثم سجّل في دورة ودفع الدفعة المقدمة على الأقل. ولا يكفي مجرد التسجيل في المنصة.',
          'عند تحقق الإحالة المؤهلة: يحصل صاحب الرابط على خصم 10% عن كل إحالة مؤهلة، ويحصل الشخص المُحال على خصم 5%. ولا يتجاوز مجموع الخصومات 20% على الطلب أو الدورة الواحدة لأي من الطرفين، مهما تعددت الإحالات.',
          'تُطبَّق خصومات صاحب الرابط على طلبه أو دورته التالية، ويُطبَّق خصم المُحال على المبلغ المتبقي من دورته أو على طلبه التالي. والخصم شخصي لا يُنقل لغيرك، ولا يُستبدل بمبلغ نقدي، ولا يُسترد، ولا يُجمع مع العروض الأخرى إلا بموافقة الشركة.',
          'لا تُحتسب الإحالة إذا أحال المستخدم نفسه أو حسابًا آخر يملكه، أو إذا كان الشخص المُحال مسجلًا لدينا من قبل. ويحق للشركة إلغاء أي خصم ناتج عن تحايل أو حسابات وهمية، وتعديل البرنامج أو إيقافه في أي وقت دون أثر على الخصومات المستحقة قبل ذلك.',
        ],
      },
      {
        h: 'الاعتراض على المدفوعات',
        p: [
          'نرجو التواصل معنا أولًا قبل الاعتراض على أي عملية دفع لدى البنك لنعالج الأمر مباشرة. ولا يمس ذلك حقك في الاعتراض على عملية لم تُجرها أو على مبلغ غير صحيح.',
          'ويُعدّ الاعتراض على عملية صحيحة بعد الانتفاع بالخدمة، بقصد استعادة ثمنها دون وجه حق، مخالفة جوهرية لهذه الشروط. ويحق لنا عندئذ تعليق الخدمة المرتبطة بالعملية، وتقديم ما يثبت الموافقة والتنفيذ إلى البنك، والمطالبة بالمبلغ المستحق وبالرسوم الفعلية التي تحملناها.',
        ],
      },
      {
        h: 'مستوى الخدمة',
        p: [
          'ننفّذ الخدمات بعناية مهنية ووفق الوصف المتفق عليه. ولا نضمن أن تعمل المنصة دون انقطاع أو خلل في كل الأوقات، ونعمل على معالجة الأعطال في أقرب وقت.',
          'ولا ينتقص ذلك من الضمان الذي يقرره النظام للمستهلك.',
        ],
      },
      {
        h: 'تحديد المسؤولية',
        p: [
          'في الحدود التي يسمح بها النظام، لا تتحمل الشركة الأضرار التي لم يكن يمكن توقعها عادةً وقت التعاقد، ولا نتائج قرارات الجهات المستقلة عنها، كالدرجات والقبول والنشر.',
          'ولا تتجاوز المسؤولية التعاقدية للشركة المبلغ الذي دفعه العميل فعليًا مقابل الخدمة محل المطالبة.',
          'ولا يسري هذا البند على الغش أو الخطأ الجسيم أو المسؤولية عن الفعل الضار، ولا على أي مسؤولية أو حق للمستهلك لا يجوز الاتفاق على خلافه نظامًا.',
        ],
      },
      {
        h: 'التعويض',
        p: [
          'يلتزم العميل بتعويض الشركة عن الأضرار والتكاليف الفعلية (بما فيها أتعاب المحاماة المعقولة) التي تنشأ عن مخالفته هذه الشروط أو الأنظمة، أو عن طريقة استخدامه للمخرجات، أو عن المواد التي زوّدنا بها.',
        ],
      },
      {
        h: 'القوة القاهرة',
        p: ['لا تُسأل الشركة عن أي تأخير أو إخفاق ناتج عن ظروف خارجة عن سيطرتها المعقولة، مثل الأعطال التقنية العامة، أو انقطاع الخدمات الخارجية، أو الكوارث، أو القرارات الحكومية. ونبلغ العميل بذلك، ويُنفَّذ الالتزام في موعد بديل بعد زوال السبب. فإن أصبح التنفيذ مستحيلًا طُبّقت الأحكام التي يقررها النظام.'],
      },
      {
        h: 'خدمات الأطراف الثالثة',
        p: [
          'تعتمد المنصة على خدمات أطراف ثالثة (مثل بوابات الدفع ومزوّدي الاستضافة ومنصات الاتصال المرئي وواتساب)، ويخضع استخدامك لها لشروطها. ولا نتحمل مسؤولية أعطالها الخارجة عن سيطرتنا، وتبقى مسؤوليتنا قائمة عن الخدمة المتعاقد عليها معنا.',
        ],
      },
      {
        h: 'التواصل والإشعارات',
        p: [
          'تُعدّ الرسائل المرسلة عبر المنصة أو البريد الإلكتروني المسجّل أو رقم الجوال/واتساب المسجّل في حسابك أو الذي تواصلت معنا منه إشعارات كتابية صحيحة ومنتجة لآثارها. وتلتزم بإبقاء بيانات تواصلك صحيحة ومحدّثة، وتوافق على تلقي رسائل تتعلق بطلباتك وحسابك.',
          'أما الرسائل التسويقية (العروض والأخبار عن خدماتنا ودوراتنا عبر البريد الإلكتروني أو واتساب أو الرسائل النصية) فلا نرسلها إلا لمن وافق عليها بموافقة مستقلة واختيارية عند التسجيل أو من إعدادات حسابه، وليست شرطًا للاستفادة من أي خدمة. ويمكنك سحب هذه الموافقة في أي وقت من حسابك أو بالرد بكلمة «إيقاف» أو بمراسلتنا، دون أن يؤثر ذلك على رسائل طلباتك وحسابك.',
        ],
      },
      {
        h: 'السجلات الإلكترونية والإثبات',
        p: [
          'تحتفظ الشركة بسجلات إلكترونية لموافقتك على هذه الشروط وعلى سياسة الإلغاء وعدم الاسترداد عند الدفع (بما في ذلك رقم الإصدار، والبصمة الرقمية لنص الإصدار الذي عُرض عليك، وتاريخ ووقت الموافقة بتوقيت الخادم، وعنوان IP، ونوع المتصفح)، وتحتفظ بأرشيف لنص كل إصدار، ولطلباتك ومدفوعاتك ومراسلاتك وعمليات التسليم. وتحتفظ الشركة بهذه السجلات، وبما يثبت تنفيذ الخدمة وتسليمها (كالمراسلات والملفات المسلَّمة وسجلات الحضور وإتاحة المحتوى)، مدة لا تقل عن سنتين من تاريخ آخر عملية دفع مرتبطة بها. وتُعدّ هذه السجلات حجة في الإثبات وفق نظام التعاملات الإلكترونية ونظام الإثبات، ما لم يثبت خلافها.',
        ],
      },
      {
        h: 'التعليق والإنهاء',
        p: [
          'يحق لنا تعليق حسابك أو إنهاء الخدمة لسبب مشروع، كمخالفة جوهرية لهذه الشروط أو احتيال أو إساءة استخدام أو متطلب نظامي. ونشعرك بالسبب ونمنحك مهلة معقولة للتصحيح، إلا إذا كانت المخالفة جسيمة أو تستدعي حماية المستخدمين أو المنصة فورًا.',
          'إذا أُنهيت الخدمة بسبب مخالفتك فلا يُسترد ما دُفع عنها، في الحدود التي يسمح بها النظام. ويحق لك الاعتراض على القرار بمراسلتنا.',
          'ويحق لك التوقف عن استخدام المنصة وطلب إغلاق حسابك في أي وقت، دون أثر على المبالغ المستحقة عن الخدمات المتعاقد عليها.',
        ],
      },
      {
        h: 'أحكام عامة',
        p: [
          'إذا اعتُبر أي حكم في هذه الشروط باطلًا، يبقى باقي الأحكام نافذًا. ولا يُعدّ عدم ممارستنا لأي حق تنازلًا عنه. ويحق للشركة التنازل عن حقوقها والتزاماتها لأي جهة تابعة أو خلف لها، بما في ذلك عند إعادة الهيكلة أو تغيير الملكية، دون الانتقاص من حقوق العميل. ولا يجوز للعميل التنازل دون موافقتنا الكتابية.',
          'تبقى أحكام السرية والملكية الفكرية وتحديد المسؤولية والتعويض وعدم التعاقد المباشر مع المدرّبين وتسوية النزاعات نافذة بعد انتهاء التعامل أو إغلاق الحساب.',
          'تسود النسخة العربية من هذه الشروط عند أي اختلاف مع ترجمتها، ما لم يقرر النظام للمستهلك حماية أوسع، وتُحتسب المدد بالتقويم الميلادي.',
        ],
      },
      {
        h: 'تعديل الشروط',
        p: [
          'قد نحدّث هذه الشروط وسياسة الخصوصية وسياسة الإلغاء وعدم الاسترداد. ويسري التحديث على الطلبات اللاحقة لنشره، ولا يسري على الطلبات المبرمة قبله، فتبقى خاضعة للإصدار الذي وافقت عليه.',
          'عند التعديل الجوهري نشعرك ونطلب موافقتك على الإصدار الجديد. وإذا لم توافق عليه فلك إغلاق حسابك، مع استكمال خدماتك القائمة وفق الإصدار السابق.',
        ],
      },
      {
        h: 'الشكاوى',
        p: [
          `ترسل شكواك إلى ${EMAIL} أو عبر واتساب المبيّن أعلى هذه الصفحة، مع رقم الطلب أو الفاتورة ووصف المشكلة. وندرسها ونرد عليك كتابيًا بالنتيجة وأسبابها.`,
          'ويحق لك في أي وقت تقديم شكواك إلى وزارة التجارة أو أي جهة مختصة أخرى.',
        ],
      },
      {
        h: 'النظام الواجب التطبيق وتسوية النزاعات',
        p: [
          'تخضع هذه الشروط وتُفسَّر وفق أنظمة المملكة العربية السعودية. ونسعى إلى حل أي خلاف وديًا خلال 30 يومًا من الإخطار به كتابيًا، دون أن يمنع ذلك أي طرف من اللجوء إلى القضاء.',
          'إذا كان العميل فردًا، تختص المحاكم المختصة في المملكة وفق قواعد الاختصاص النظامية، بما فيها ما يراعي مكان إقامته. وإذا كان جهة، تختص المحاكم المختصة في مدينة جدة، ما لم ينص العقد على غير ذلك.',
          'في التعاقدات مع الجهات فقط، يجوز النص في العقد على إحالة النزاع إلى التحكيم لدى المركز السعودي للتحكيم التجاري، ويكون مقر التحكيم مدينة جدة ولغته العربية.',
          'لا يخلّ ما ورد في هذه الشروط بأي حق نظامي للمستهلك لا يجوز الاتفاق على خلافه.',
        ],
      },
    ],
  },
  en: {
    title: 'Terms & Conditions',
    intro:
      'These Terms & Conditions (“Terms”) govern your use of pioneersresearch.com and everything we provide through it or through linked channels (such as WhatsApp and email). By using the platform, creating an account, requesting any service, or making any payment, you confirm you have read, understood, and agreed to be bound by these Terms, which together with our Privacy Policy and Cancellation & No-Refund Policy form the entire agreement between you and us.',
    sections: [
      { h: 'Service provider & legal status', p: [`The platform and services are provided by ${COMPANY_EN} (the “Company”, “we”).`, 'The Company is an independent legal entity with limited liability, operating under its Ministry of Investment licence and the laws of Saudi Arabia. Every contract or obligation arising from the platform or its services is made with the Company in its corporate capacity alone, and its liability is limited to its own separate assets.', 'No personal liability arises under these Terms or any service or dealing for the Company’s partner, manager, employees, trainers or collaborators, and no claim may be brought against them personally, all to the extent permitted by law.'] },
      { h: 'Definitions', p: ['“Platform”: pioneersresearch.com and related apps. “Customer”/“you”: anyone, individual or organization, using the platform, creating an account, requesting or paying for a service. “Services”: courses, mentoring, research and statistical consulting, review, live sessions and workshops, institutional programs and any other service we provide. “Deliverables”: files, reports, analyses, notes or materials we deliver. “Quote”: our offer setting the scope, price, duration and any special terms.', '“Organization”: any entity contracting with us for its staff, such as hospitals, research centers, universities, training centers, government bodies and companies. “Trainee”: anyone enrolled in a program contracted by an Organization. “Packages”: the program formats shown on the “For organizations” page.'] },
      { h: 'Electronic acceptance', p: ['Registering, clicking accept, sending a request, accepting a quote through any channel, or paying constitutes express electronic acceptance of these Terms, with the same legal effect as a handwritten signature under the Electronic Transactions Law.', 'Before every payment on the platform you are asked for a separate confirmation, by ticking a box that is never pre-ticked, that you accept the Cancellation & No-Refund Policy and the immediate start of the service; it is recorded with its date and time, and no payment starts without it. Pressing the payment button after that concludes the contract and creates an obligation to pay.'] },
      { h: 'Eligibility & account', p: ['You must be at least 18. Anyone younger may only hold an account or contract through their guardian, who accepts these Terms on their behalf and is responsible for use and payment.', 'You must provide accurate information and are solely responsible for your credentials and all activity under your account. Sharing, selling or transferring accounts is prohibited.', 'We may decline any registration or request before accepting it. We suspend or close an existing account only for a legitimate reason, under “Suspension & termination”.'] },
      { h: 'Nature of services & academic integrity', p: ['Our services are educational, training, mentoring and consulting in nature. Deliverables are reference and learning materials for your personal use.', 'You alone are responsible for how you use deliverables and for complying with your university’s, institution’s or publisher’s rules, including academic-integrity, plagiarism and disclosure policies. The Company bears no responsibility for any action, decision or penalty taken against you.', 'We do not guarantee any grade, acceptance of a proposal, thesis or paper, supervisor or committee approval, or publication — these are decisions of independent parties.', 'We may refuse or stop any request we consider unlawful or contrary to research ethics, and will tell the customer why.', 'Courses, educational content and research services are educational and research-oriented; they are not medical advice, diagnosis or treatment for any patient and must not be relied on for clinical decisions, unless otherwise agreed in a separate written contract with a healthcare organization.'] },
      { h: 'Requests & quotes', p: ['Research services are priced per request according to size, field and duration; we send a quote defining scope, price and approximate timeline. Course prices are shown in SAR on their pages.', 'A quote is valid for 7 days unless stated otherwise; we may amend or withdraw it before payment.', 'Our obligation is limited to the quoted scope. Any addition or change to requirements, title, methodology or data after acceptance — including changes requested by your supervisor or committee — is additional work quoted separately.', 'If you made a mistake in your order details, tell us within 24 hours of sending it and we will correct it, unless you have already benefited from the service. If we make an unintentional mistake in a price or description, we will tell you as soon as we know and before the service starts; you may then continue on the corrected terms, or terminate and recover what you paid.'] },
      { h: 'Payment', p: ['Courses and sessions are paid in full in advance. Research and consulting services are paid in two stages set out in the quote: a first payment before work starts, and the balance when the work is complete and before final delivery, each stage with its own invoice for its amount. The first payment is part of the price, not earnest money giving a right to withdraw. The quote or contract may instead require full payment in advance or another schedule tied to the stages of the work. We start each stage only after its payment is confirmed.', 'All prices and amounts are in Saudi riyals unless stated otherwise. If a due payment is late, the Company may suspend the service or content access until payment, without charging any late interest, while reserving its right to claim the amount.', 'Payment is made through an online payment gateway licensed by the Saudi Central Bank, by mada card, or by bank transfer to the Company’s account. We do not store your card data; the gateway processes it directly. We never charge the customer any fee for paying online.', 'You bear any transfer or bank fees on your side. The Company issues an invoice for each transaction.', 'The Company is not currently VAT-registered as it has not reached the mandatory threshold; if registration becomes mandatory, VAT will be added and shown on quotes and invoices.'] },
      { h: 'Performance & delivery', p: ['The delivery period starts from the later of payment confirmation and our receipt of all materials, data and information we need from you. Any delay on your side extends delivery by the same period. The date set in the quote or on the course page is the agreed performance date, and we will tell you of any delay we expect on our side.', 'Delivery is electronic via the platform, email or WhatsApp and is complete once deliverables are sent. There are no physical goods or shipping.', 'You have 7 days from delivery to send written in-scope remarks; after that, deliverables are deemed accepted, without affecting your statutory rights where they are defective or not as agreed.', 'If you stop responding or providing what we need for 30 consecutive days, we will notify you in writing and give you 7 days to reply. If you do not, we may close the request and deliver the work completed so far, and what was paid for it is not refunded.'] },
      { h: 'Revisions', p: ['Services include two (2) rounds of in-scope revisions, requested within 14 days of delivery.', 'New requirements, changes of title, aims, methodology or data, or any work outside the quote are not revisions and are quoted separately.'] },
      { h: 'Cancellation & no refunds', p: ['All payments are final and non-refundable, except where the law requires otherwise, in the cases listed exhaustively in our Cancellation & No-Refund Policy, which forms part of these Terms.', 'By your consent at payment you ask for the service to start immediately and acknowledge that the statutory right to terminate ends as soon as you use or benefit from the service.'] },
      { h: 'Contracts with organizations', p: ['These Terms apply to Organization contracts; where they conflict, the approved quote or signed contract prevails, including program scope, payment schedule, rescheduling notice and deliverables. Anything the quote or contract does not cover is governed by these Terms.', 'Packages and the commitments shown on the “For organizations” page are indicative, to illustrate engagement models; what binds both parties is the formal quote issued in the Organization’s name once approved. Any benefit stated in a package (such as crediting a pilot workshop toward a later program) applies on the terms stated there.', 'Whoever approves a quote or signs a contract for an Organization confirms they are legally authorised to do so, and the Organization is bound by it.', 'The Organization is responsible for the accuracy of its staff data, for any internal approvals, for informing trainees that their program progress data will be shared with it, for providing the venue, equipment and access permits for on-site delivery, and for ensuring trainees comply with these Terms when using the platform.', 'Each party will keep confidential the non-public information it receives from the other and use it only to perform the contract; this survives termination.', 'Both parties will comply with anti-bribery and anti-corruption laws; neither may offer or give any gift or benefit to the other’s staff to influence the contract or its performance.', 'Where the Organization is a government body and government procurement rules impose mandatory terms, those terms apply to the extent required.', 'The Company’s total liability to an Organization shall not exceed the amounts it actually paid for the program giving rise to the claim, except for fraud, gross negligence and anything that cannot be excluded by law.'] },
      { h: 'Courses, digital content & live sessions', p: ['Course subscribers receive a limited, personal, non-transferable licence to access content during its availability. Recording, copying or sharing content or access codes is prohibited; we may revoke the access of anyone who breaches this, and what they paid is not refunded.', 'Live sessions run at their scheduled times; sessions you miss are not compensated. Individuals may reschedule one session with at least 24 hours’ notice, subject to availability; Organization programs follow the rescheduling notice set in their quote or package.', 'The Company may record live sessions for quality purposes and to make recordings available to enrolled participants, who will be informed. Participants may not record, film or publish sessions without the Company’s written permission.'] },
      { h: 'Certificates & accreditation', p: ['The Company issues digitally verifiable completion certificates when program requirements are met, and may revoke any certificate obtained unlawfully.', 'Company certificates are training-completion certificates issued by the Company; they are not an academic qualification, degree or professional licence, and carry no governmental or professional accreditation unless the program description expressly says so.', 'Counting hours toward continuing medical education or any professional accreditation is decided by the competent body (such as the Saudi Commission for Health Specialties or the trainee’s employer). The Company will provide the required outline and hours but does not guarantee accreditation.'] },
      { h: 'Trainers & collaborators', p: ['The Company may engage qualified trainers for research and consulting services and for courses and training programs, working as independent collaborators; the Company remains responsible to the customer for the contracted service. Trainers’ personal views outside the service do not represent the Company.', 'The customer — individual or Organization — will not contract, directly or through another party, with any trainer met through the Company for services of the same nature, during the engagement and for twelve (12) months after it ends, without the Company’s written consent.', 'All amounts for services and courses are paid to the Company alone, against an invoice in its name. The customer may not pay any amount to a trainer directly or to any other account, and such a payment is not recognised. The Company pays trainers from its own bank account under its agreement with them.'] },
      { h: 'Intellectual property', p: ['All platform content, materials, courses, designs, trademarks, templates and methods are owned by or licensed to the Company and legally protected.', 'After full payment, you may use the deliverables of your request for your personal purposes. The Company retains its rights in its tools, templates and general know-how and may reuse them without any data identifying you.', 'You retain ownership of the data and materials you provide and license us to use them as needed to perform the service.'] },
      { h: 'Confidentiality', p: ['We keep your files and research data confidential and do not disclose them outside the team working on your request, except with your consent or as required by a competent authority.'] },
      { h: 'Your obligations & prohibited use', p: ['You may not use the platform unlawfully, submit forged data or documents, infringe others’ rights, attempt to hack, disrupt or scrape the platform, abuse our team, circumvent payment, exchange contact details with specialists or users in order to deal off the platform, or resell our services or deliverables without written permission.', 'Communication about requests must take place on the platform. You acknowledge that the platform administration can access chats and that phone numbers, emails and outside links are masked automatically, as described in the Privacy Policy.', 'You confirm that materials and data you provide are yours or that you may use them, and that you obtained any ethical approvals required to collect them.'] },
      { h: 'Your content & reviews', p: ['You are responsible for content you post. By submitting a review you grant us a free, non-exclusive right to publish it on the platform and our channels with your first name; we may remove violating content.'] },
      { h: 'Referral programme', p: ['Each user has a personal referral link. A referral qualifies only if the referred person creates a new account through the link, then enrols in a course and pays at least the down payment; signing up alone does not qualify.', 'For each qualifying referral, the link owner earns a 10% discount and the referred person a 5% discount. Total discounts may not exceed 20% on any single order or course for either party, however many referrals are made.', 'The link owner’s discounts apply to their next order or course; the referred person’s discount applies to the remaining balance of their course or their next order. Discounts are personal, non-transferable, have no cash value, are non-refundable, and cannot be combined with other offers unless the Company agrees.', 'Self-referrals, referrals to another account you own, and people already registered with us do not qualify. The Company may cancel any discount obtained through abuse or fake accounts, and may change or end the programme at any time without affecting discounts already earned.'] },
      { h: 'Payment disputes', p: ['Please contact us before disputing any payment with your bank so that we can deal with it directly. This does not affect your right to dispute a transaction you did not make or an incorrect amount.', 'Disputing a valid transaction after using the service, in order to recover its price without right, is a material breach of these Terms. We may then suspend the service linked to that transaction, give the bank proof of consent and performance, and claim the amount due and the actual fees we incurred.'] },
      { h: 'Service standard', p: ['We perform the services with professional care and as described and agreed. We do not guarantee that the platform will run without interruption or error at all times, and we work to fix faults as soon as possible.', 'This does not reduce any warranty the law gives consumers.'] },
      { h: 'Limitation of liability', p: ['To the extent permitted by law, the Company is not liable for damage that could not ordinarily have been foreseen when contracting, nor for the decisions of independent parties, such as grades, acceptance and publication.', 'The Company’s contractual liability does not exceed the amount you actually paid for the service giving rise to the claim.', 'This section does not apply to fraud, gross negligence or liability for harmful acts, nor to any liability or consumer right that cannot be excluded by law.'] },
      { h: 'Indemnity', p: ['You will compensate the Company for actual damage and costs (including reasonable legal fees) arising from your breach of these Terms or the law, your use of deliverables, or materials you provided.'] },
      { h: 'Force majeure', p: ['We are not liable for delay or failure caused by circumstances beyond our reasonable control, such as general technical failures, third-party outages, disasters or government decisions. We will tell you and perform at an alternative date once the cause ends. If performance becomes impossible, the rules set by law apply.'] },
      { h: 'Third-party services', p: ['The platform relies on third parties (payment gateways, hosting, video, WhatsApp); your use of them is subject to their terms. We are not responsible for their failures beyond our control, and remain responsible for the service you contracted with us.'] },
      { h: 'Communications & notices', p: ['Messages sent through the platform, to your registered email, or to the mobile/WhatsApp number registered in your account or that you contacted us from are valid written notices. You must keep your contact details accurate and up to date, and you agree to receive messages about your requests and account.', 'Marketing messages (offers and news about our services and courses by email, WhatsApp or SMS) are sent only to those who gave a separate, optional consent at sign-up or in their account settings; it is never a condition of any service. You can withdraw it at any time from your account, by replying “STOP” or by contacting us; this does not affect messages about your requests and account.'] },
      { h: 'Electronic records & evidence', p: ['The Company keeps electronic records of your acceptance of these Terms and of the Cancellation & No-Refund Policy at payment (including the version, the digital fingerprint of the exact text shown to you, the server date and time, IP address and browser type), keeps an archive of the text of every version, and keeps records of your requests, payments, communications and deliveries. The Company keeps these records, and proof that the service was performed and delivered (such as messages, delivered files, attendance and content access), for at least two years from the last payment they relate to. These records constitute evidence under the Electronic Transactions Law and the Law of Evidence unless proven otherwise.'] },
      { h: 'Suspension & termination', p: ['We may suspend your account or end a service for a legitimate reason, such as a material breach of these Terms, fraud, misuse or a legal requirement. We will tell you the reason and give you reasonable time to put it right, unless the breach is serious or users or the platform need immediate protection.', 'If a service ends because of your breach, what was paid for it is not refunded, to the extent permitted by law. You may object to the decision by writing to us.', 'You may stop using the platform and ask us to close your account at any time, without affecting amounts due for services already contracted.'] },
      { h: 'General', p: ['If any provision is held invalid, the rest remain in force. Our failure to exercise a right is not a waiver. The Company may assign its rights and obligations to an affiliate or successor, including on restructuring or change of ownership, without reducing your rights; you may not assign without our written consent.', 'Provisions on confidentiality, intellectual property, limitation of liability, indemnity, non-solicitation of trainers and dispute resolution survive the end of the relationship or account closure.', 'The Arabic version of these Terms prevails over any translation, unless the law gives the consumer wider protection; periods are counted in the Gregorian calendar.'] },
      { h: 'Changes', p: ['We may update these Terms, the Privacy Policy and the Cancellation & No-Refund Policy. An update applies to orders made after it is published, not to orders concluded before it, which remain subject to the version you accepted.', 'For material changes we notify you and ask you to accept the new version. If you do not accept it, you may close your account, and your ongoing services are completed under the previous version.'] },
      { h: 'Complaints', p: [`Send your complaint to ${EMAIL} or by the WhatsApp number shown at the top of this page, with the request or invoice number and a description of the problem. We review it and reply in writing with the outcome and reasons.`, 'You may complain to the Ministry of Commerce or any other competent authority at any time.'] },
      { h: 'Governing law & disputes', p: ['These Terms are governed by and construed under the laws of the Kingdom of Saudi Arabia. We try to settle any dispute amicably within 30 days of written notice, without preventing either party from going to court.', 'Where the customer is an individual, the competent courts in the Kingdom have jurisdiction under the statutory rules, including those that take account of the customer’s place of residence. Where the customer is an Organization, the competent courts in Jeddah have jurisdiction unless the contract says otherwise.', 'For Organization contracts only, the contract may refer disputes to arbitration at the Saudi Center for Commercial Arbitration, seated in Jeddah, in Arabic.', 'Nothing in these Terms affects non-waivable statutory consumer rights.'] },
    ],
  },
}

// ── Privacy Policy (PDPL) ─────────────────────────────────────────────────
export const PRIVACY: Record<Lang, Doc> = {
  ar: {
    title: 'سياسة الخصوصية',
    intro:
      'تشرح هذه السياسة كيف نجمع بياناتك الشخصية ونستخدمها ونحميها ونشاركها وننقلها، وحقوقك تجاهها، وفقًا لنظام حماية البيانات الشخصية في المملكة العربية السعودية ولوائحه التنفيذية. باستخدامك المنصة فإنك تقرّ بأنك اطلعت على هذه السياسة.',
    sections: [
      { h: 'جهة التحكم في البيانات', p: [`جهة التحكم في بياناتك هي ${COMPANY_AR} ولأي استفسار يتعلق بالخصوصية أو لممارسة حقوقك: ${EMAIL}.`] },
      {
        h: 'البيانات التي نجمعها',
        p: [
          'بيانات الهوية والتواصل: الاسم، اسم المستخدم، البريد الإلكتروني، رقم الجوال، الصورة الشخصية (اختيارية).',
          'البيانات الأكاديمية وبيانات الطلبات: التخصص، المرحلة الدراسية، الجهة التعليمية، تفاصيل طلباتك، والملفات والبيانات البحثية التي ترفعها.',
          'بيانات المعاملات: سجل طلباتك وفواتيرك وحالة الدفع. أما بيانات بطاقتك فتعالجها بوابة الدفع مباشرة ولا نطّلع عليها ولا نخزّنها.',
          'المراسلات: رسائلك معنا عبر المنصة أو البريد أو واتساب، ومحادثاتك داخل المنصة مع المختصين المكلّفين بطلبك أو مع المستخدمين الآخرين، وتقييماتك وتعليقاتك.',
          'البيانات التقنية: عنوان IP، نوع الجهاز والمتصفح، أوقات الدخول، وسجلات الأمان.',
          'بيانات التدريب: التسجيل في البرامج، والواجبات والدرجات، وسجل حضور الجلسات، والشهادات الصادرة، وتسجيلات الجلسات المباشرة عند تسجيلها.',
          'سجل الموافقات: موافقتك على الشروط والسياسات وعلى سياسة الإلغاء وعدم الاسترداد عند الدفع، وموافقتك على الرسائل التسويقية أو سحبها، ورقم الإصدار وبصمة نصه، وتاريخ ووقت الموافقة، وعنوان IP، ونوع المتصفح.',
          'بيانات الجهات: اسم الجهة وبيانات السجل وبيانات ممثلها المسؤول عن التواصل.',
        ],
      },
      { h: 'مصادر البيانات', p: ['نجمع البيانات منك مباشرة، ومن تسجيل الدخول عبر Google عند اختيارك ذلك، وتلقائيًا من استخدامك المنصة.', 'والبيانات اللازمة لإنشاء الحساب وتنفيذ الطلب والدفع إلزامية، وما عداها اختياري. وعدم تقديم اللازم منها قد يحول دون تقديم الخدمة.'] },
      {
        h: 'أغراض المعالجة',
        p: [
          'إنشاء حسابك وإدارته، وتقديم الخدمات والدورات وتنفيذ الطلبات، وإعداد عروض الأسعار والفواتير وتحصيل المبالغ، والتواصل معك بخصوص طلباتك وجلساتك، وإصدار الشهادات والتحقق منها، وتحسين المنصة وحمايتها من الاحتيال وإساءة الاستخدام، والامتثال للالتزامات النظامية، وإرسال عروض وأخبار عن خدماتنا ودوراتنا عبر البريد الإلكتروني أو واتساب أو الرسائل النصية لمن منحنا موافقة مستقلة واختيارية على ذلك فقط (ويمكنك سحبها في أي وقت من حسابك أو بالرد بكلمة «إيقاف»).',
          'رقم الجوال: نستخدمه للتواصل معك عبر واتساب أو الاتصال بخصوص حسابك وطلباتك ودوراتك، ولا يظهر إلا لإدارة المنصة، ولا يظهر للمدرّبين أو المستخدمين الآخرين.',
          'سجل الموافقات: نحتفظ به لإثبات موافقتك على الشروط والسياسات وإصداراتها.',
        ],
      },
      { h: 'الأساس النظامي', p: ['نعالج بياناتك بناءً على: موافقتك، أو ضرورة المعالجة لتنفيذ العقد معك، أو التزام نظامي علينا، أو مصلحتنا المشروعة في تشغيل المنصة وتأمينها بما لا يضر بحقوقك. أما البيانات الحساسة (كالبيانات الصحية) فلا نعالجها إلا بموافقتك الصريحة التي تمنحها عند رفعها، أو في الحالات التي يجيزها النظام.'] },
      {
        h: 'مزوّدو الخدمة ومشاركة البيانات',
        p: [
          'لا نبيع بياناتك ولا نؤجّرها. نشاركها فقط بالقدر اللازم مع: فريق العمل والمختصين المكلّفين بطلبك (ولا يظهر لهم رقم جوالك أو بريدك الإلكتروني)؛ ومزوّدي الخدمات التقنية الذين يعالجونها نيابة عنا، ومنهم: Supabase (الاستضافة وقواعد البيانات — خوادم في الاتحاد الأوروبي)، وCloudflare (تشغيل الموقع وحمايته — شبكة عالمية)، وGoogle (تسجيل الدخول، وخدمة البريد الإلكتروني، ونماذج الذكاء الاصطناعي Gemini المستخدمة في ترجمة المحتوى، وقياس نتائج إعلاناتنا إذا وافقت على ذلك)، وDaily.co (الجلسات المرئية المباشرة)، وبوابة الدفع الإلكتروني «بيلينك» (شركة وصلة الدفع، المرخّصة من البنك المركزي السعودي) التي نشارك معها عند الدفع اسمك ورقم جوالك وبريدك الإلكتروني ووصف الطلب ومبلغه لإنشاء فاتورة الدفع، وتعالج هي بيانات بطاقتك مباشرة، وMeta/واتساب (التواصل).',
          'الجهة الراعية لتدريبك: إذا كان تسجيلك في برنامج تعاقدت عليه جهتك (كمستشفى أو جامعة أو مركز تدريب)، نشارك معها بيانات تقدّمك في ذلك البرنامج فقط: الاسم، واسم المستخدم، ونسبة التقدّم، والواجبات المسلّمة، والدرجات، والحضور، والشهادة الصادرة. ولا نشارك معها رسائلك أو ملفاتك أو بياناتك في البرامج الأخرى أو رقم جوالك.',
          'وقد نفصح عن البيانات للجهات الحكومية أو القضائية المختصة متى ألزمنا النظام بذلك.',
        ],
      },
      {
        h: 'نقل البيانات خارج المملكة',
        p: [
          'يقع بعض مزوّدي الخدمات المذكورين خارج المملكة العربية السعودية، وقد تُخزَّن بياناتك أو تُعالَج لديهم. ونقتصر في ذلك على الحد الأدنى من البيانات اللازمة، ونعتمد في ذلك على الضمانات المناسبة التي تقررها لائحة نقل البيانات الشخصية خارج المملكة، ومنها اتفاقيات معالجة البيانات والبنود التعاقدية المعيارية مع هؤلاء المزوّدين، ونتحقق من أن النقل لا يمس الأمن الوطني أو مصالح المملكة ولا يضر بخصوصية أصحاب البيانات.',
        ],
      },
      {
        h: 'مراجعة المحادثات وحماية التعامل',
        p: [
          'المحادثات داخل المنصة، بما فيها المحادثات بين العميل والمختص المكلّف بطلبه والرسائل بين المستخدمين، تطّلع عليها إدارة المنصة لأغراض ضمان الجودة وحل النزاعات ومنع الاحتيال وحماية حقوق الأطراف.',
          'ويقوم النظام آليًا بحجب أرقام الهواتف والبريد الإلكتروني وروابط التواصل الخارجية في الرسائل، ويرصد محاولات نقل التواصل إلى خارج المنصة، ويحتفظ بنص الرسالة الأصلي لدى الإدارة فقط مدة اثني عشر (12) شهرًا لأغراض الإثبات، ثم يُتلف. ولا يُطّلع على هذا النص إلا الإدارة.',
        ],
      },
      { h: 'الترجمة الآلية', p: ['قد تُترجم بعض النصوص في المنصة (كمحتوى الدورات والمقالات التي تنشرها الإدارة) آليًا باستخدام نماذج Gemini لدى Google. ولا تُرسل محادثاتك أو ملفاتك البحثية لهذا الغرض.'] },
      { h: 'البيانات البحثية الحساسة', p: ['إذا تضمنت ملفاتك بيانات صحية أو بيانات مشاركين في بحثك، فأنت مسؤول عن الحصول على الموافقات الأخلاقية اللازمة وعن إزالة البيانات التعريفية قبل رفعها ما أمكن. ويُطلب منك عند إرسال الطلب تأكيد ذلك والموافقة الصريحة على معالجتها لتنفيذ طلبك، ويُسجَّل هذا التأكيد. ونلتزم بعدم استخدامها إلا لتنفيذ طلبك، وبإتلافها بعد انتهاء الغرض منها.'] },
      { h: 'ملفات تعريف الارتباط والتخزين المحلي', p: ['نستخدم التخزين المحلي وملفات ضرورية فقط لتشغيل تسجيل الدخول وحفظ تفضيلاتك (كاللغة) وتذكّر رابط الإحالة ومصدر زيارتك الأولى (مثل الإعلان الذي أوصلك) لربطه بطلبك. ونحتفظ كذلك بأعداد يومية مجمّعة للزيارات والنقرات بحسب مصدرها، لا تتضمن ما يحدّد هويتك.', 'أداة قياس الإعلانات من Google: إذا وافقت في نافذة الموافقة، نحمّل عند تصفحك الصفحات العامة أداة Google Tag Manager لنعرف هل أدّت إعلاناتنا على Google إلى زيارة أو تواصل أو طلب. وقد تضع Google عندئذ ملفات تعريف ارتباط في متصفحك، وتعالج عنوان IP ونوع الجهاز والمتصفح والصفحات التي زرتها ومعرّف النقرة على الإعلان، وقد يكون ذلك على خوادم خارج المملكة. ولا نرسل إليها عبر هذه الأداة اسمك أو رقم جوالك أو بريدك الإلكتروني أو محتوى طلبك أو ملفاتك. ولا تعمل الأداة إذا رفضت أو لم تختر، ولا يؤثر الرفض في استخدامك للمنصة. ويمكنك الرجوع عن موافقتك في أي وقت من «إعدادات الخصوصية» أسفل الموقع.', 'وهذا منفصل عن رسائل العروض التي نرسلها إليك مباشرة والمذكورة في أغراض المعالجة. ويمكنك أيضًا التحكم في الملفات من إعدادات متصفحك.'] },
      { h: 'أمن البيانات', p: ['نطبّق تدابير تقنية وتنظيمية معقولة، منها التشفير أثناء النقل، والتحكم في الصلاحيات، والتحقق الثنائي لحسابات الإدارة. ومع ذلك لا يمكن ضمان أمان أي نقل عبر الإنترنت بشكل مطلق. وعند وقوع حادثة تسرّب تمس بياناتك نتخذ الإجراءات اللازمة لاحتوائها، ونبلغ الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا) خلال 72 ساعة من علمنا بها، ونبلغك ونبلغ وزارة التجارة خلال ثلاثة أيام من علمنا بها، مع بيان نطاقها وآثارها والتدابير المتخذة، وذلك وفق ما يوجبه النظام.'] },
      { h: 'مدة الاحتفاظ', p: ['نحتفظ ببياناتك طوال نشاط حسابك وبالقدر اللازم لتقديم الخدمة، ونحتفظ بالسجلات المالية والفواتير وسجلات الموافقات للمدد التي توجبها الأنظمة أو التي تلزم لإثبات الحقوق، ونحتفظ بسجلات الطلبات والمدفوعات والمراسلات المرتبطة بها وما يثبت تنفيذ الخدمة مدة لا تقل عن سنتين من تاريخ آخر دفعة، لإثبات الحقوق عند أي اعتراض على عملية دفع، ولو طلبت حذف حسابك. وتُحفظ تسجيلات الجلسات مدة إتاحة البرنامج ثم تُحذف. وبعد ذلك نتلف البيانات أو نجعلها مجهولة الهوية. ويمكنك طلب حذف حسابك في أي وقت مع مراعاة ما يلزمنا الاحتفاظ به نظامًا.'] },
      { h: 'حقوقك', p: [`لك الحق في: العلم بكيفية معالجة بياناتك، والوصول إليها والحصول على نسخة منها، وطلب تصحيحها أو استكمالها أو تحديثها، وطلب إتلافها متى انتفت الحاجة إليها، والرجوع عن موافقتك، والاعتراض على الرسائل التسويقية. لممارسة أي حق راسلنا على ${EMAIL} أو من إعدادات حسابك، وسنرد خلال 30 يومًا من استلام الطلب، ويجوز تمديدها وفق ما تسمح به اللائحة مع إشعارك بذلك. وقد نطلب ما يلزم للتحقق من هويتك قبل تنفيذ الطلب. ولك حق تقديم شكوى إلى الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا).`] },
      { h: 'القاصرون', p: ['المنصة موجّهة لمن بلغوا 18 عامًا. ولا نجمع بيانات من هم دون ذلك إلا عن طريق وليّ أمرهم وبموافقته، وإذا علمنا بجمع بيانات قاصر دون هذه الموافقة نتلفها.'] },
      { h: 'تعديل السياسة', p: ['قد نحدّث هذه السياسة، ونعلن التغييرات الجوهرية عبر المنصة والبريد الإلكتروني، ونطلب موافقتك على الإصدار الجديد عند دخولك التالي متى كان ذلك لازمًا، ويسري التحديث من تاريخ نشره.'] },
    ],
  },
  en: {
    title: 'Privacy Policy',
    intro:
      'This policy explains how we collect, use, protect, share and transfer your personal data, and your rights, under the Saudi Personal Data Protection Law (PDPL) and its regulations. By using the platform you acknowledge this policy.',
    sections: [
      { h: 'Data controller', p: [`The controller is ${COMPANY_EN} Privacy questions and rights requests: ${EMAIL}.`] },
      { h: 'Data we collect', p: ['Identity & contact: name, username, email, mobile number, profile photo (optional).', 'Academic & request data: field, stage, institution, request details, and files and research data you upload.', 'Transactions: your requests, invoices and payment status. Card data is processed by the payment gateway directly; we never see or store it.', 'Communications: your messages via the platform, email or WhatsApp, your in-platform chats with the specialists assigned to your request or with other users, and your reviews and comments.', 'Technical data: IP address, device and browser type, sign-in times and security logs.', 'Training data: program enrolments, assignments and grades, session attendance, certificates issued, and live-session recordings where sessions are recorded.', 'Consent records: your acceptance of our terms and policies and of the Cancellation & No-Refund Policy at payment, your marketing consent or its withdrawal, the version and fingerprint of its text, the date and time, IP address and browser type.', 'Organization data: organization name, registration details and its contact representative’s details.'] },
      { h: 'Sources', p: ['Directly from you, from Google sign-in when you choose it, and automatically from your use of the platform.', 'Data needed to create your account, perform your request and take payment is mandatory; anything else is optional. Without the mandatory data we may be unable to provide the service.'] },
      { h: 'Purposes', p: ['Creating and managing your account; providing services and courses; quotes, invoices and payments; communicating about your requests and sessions; issuing and verifying certificates; improving and protecting the platform against fraud and abuse; legal compliance; and sending offers and news about our services and courses by email, WhatsApp or SMS only to those who gave us a separate, optional consent (you can withdraw it at any time from your account or by replying “STOP”).', 'Mobile number: used to contact you by WhatsApp or phone about your account, requests and courses; visible only to the platform admin, never to trainers or other users.', 'Consent records: kept to prove your acceptance of our terms and policies and their versions.'] },
      { h: 'Legal basis', p: ['Your consent, performance of our contract with you, our legal obligations, or our legitimate interest in operating and securing the platform without harming your rights. Sensitive data (such as health data) is processed only with the explicit consent you give when uploading it, or where the law permits.'] },
      { h: 'Service providers & sharing', p: ['We never sell or rent your data. We share it only as needed with: the team and specialists assigned to your request (who do not see your mobile number or email); and technical providers processing it on our behalf, including Supabase (hosting & database — EU servers), Cloudflare (site delivery & protection — global network), Google (sign-in, email, and Gemini AI models used to translate content, and measuring our ads if you consent), Daily.co (live video sessions), the payment gateway Paylink (Waslah Al-Daf’, licensed by the Saudi Central Bank), with which we share your name, mobile number, email, and the request description and amount when you pay, so it can create the payment invoice, and which processes your card data directly, and Meta/WhatsApp (communication).', 'Your sponsoring organization: if you are enrolled in a program your organization contracted (e.g. a hospital, university or training center), we share with it your progress in that program only: name, username, progress, submitted assignments, grades, attendance and certificate. We do not share your messages, files, other programs or mobile number with it.', 'We may disclose data to competent government or judicial authorities where required by law.'] },
      { h: 'Transfers outside Saudi Arabia', p: ['Some of these providers are located outside the Kingdom and your data may be stored or processed there. We limit this to the minimum necessary and rely on the appropriate safeguards set by the Regulation on Personal Data Transfer outside the Kingdom, including data processing agreements and standard contractual clauses with these providers, and we check that transfers do not affect national security or the Kingdom’s interests or harm data subjects’ privacy.'] },
      { h: 'Chat review & safe dealing', p: ['Chats on the platform — including chats between a customer and the specialist assigned to their request, and messages between users — are accessible to the platform administration for quality assurance, dispute resolution, fraud prevention and protecting the parties’ rights.', 'The system automatically masks phone numbers, email addresses and outside contact links in messages and detects attempts to move contact off the platform; the original text of such a message is kept by the administration only, for twelve (12) months as evidence, and then destroyed. Only the administration can see that text.'] },
      { h: 'Machine translation', p: ['Some texts on the platform (such as course and article content published by the administration) may be machine-translated using Google’s Gemini models. Your chats and research files are not sent for this purpose.'] },
      { h: 'Sensitive research data', p: ['If your files contain health data or data about your study participants, you are responsible for the required ethical approvals and for de-identifying it before upload where possible. When sending a request you are asked to confirm this and to give explicit consent to its processing for your request, and that confirmation is recorded. We use it only to perform your request and destroy it once that purpose ends.'] },
      { h: 'Cookies & local storage', p: ['We use local storage and essential files only to run sign-in, save preferences (such as language) and remember a referral link and the source of your first visit (e.g. the ad that brought you) to attach it to your request. We also keep daily totals of visits and clicks by source, which do not identify you.', 'Google ad measurement: if you accept in the consent notice, we load Google Tag Manager while you browse the public pages to learn whether our Google ads led to a visit, a contact or a request. Google may then place cookies in your browser and process your IP address, device and browser type, the pages you visited and the ad click identifier, possibly on servers outside the Kingdom. We do not send it your name, mobile number, email, request content or files through this tool. It does not run if you decline or make no choice, and declining does not affect your use of the platform. You can withdraw your consent at any time from “Privacy settings” at the bottom of the site.', 'This is separate from the offers we send you directly, described under Purposes. You can also control these files in your browser.'] },
      { h: 'Security', p: ['We apply reasonable technical and organisational measures, including encryption in transit, access controls and two-step verification for admin accounts. No internet transmission is perfectly secure. If a breach affects your data we take the steps needed to contain it, notify the Saudi Data & AI Authority (SDAIA) within 72 hours of becoming aware of it, and notify you and the Ministry of Commerce within three days of becoming aware of it, explaining its scope, effects and the measures taken, as the law requires.'] },
      { h: 'Retention', p: ['We keep data while your account is active and as needed to provide services, and keep financial records, invoices and consent records for legally required periods or as needed to establish rights. We keep records of requests, payments, related communications and proof of performance for at least two years from the last payment, to establish rights if a payment is disputed, even if you ask to delete your account. Session recordings are kept while the program is available, then deleted. Afterwards we destroy or anonymise data. You can ask to delete your account at any time, subject to what we must legally retain.'] },
      { h: 'Your rights', p: [`You may be informed about processing; access and obtain a copy of your data; request correction, completion or updating; request destruction when no longer needed; withdraw consent; and object to marketing. Contact ${EMAIL} or use your account settings; we respond within 30 days of receiving the request, extendable as the regulations allow with notice to you. We may ask for what is needed to verify your identity first. You may also complain to the Saudi Data & AI Authority (SDAIA).`] },
      { h: 'Minors', p: ['The platform is intended for users aged 18+. We collect data of younger people only through their guardian and with the guardian’s consent; if we learn a minor’s data was collected without it, we destroy it.'] },
      { h: 'Changes', p: ['We may update this policy; we announce material changes on the platform and by email and, where needed, ask you to accept the new version on your next sign-in. Updates apply from publication.'] },
    ],
  },
}

// ── Cancellation & No-Refund Policy ───────────────────────────────────────
// No refunds is the rule. The only exceptions are those the law imposes and
// forbids waiving (E-Commerce Law arts. 4, 13, 14; Civil Transactions Law
// arts. 110, 145): dropping them would void the clause, not strengthen it.
export const REFUND: Record<Lang, Doc> = {
  ar: {
    title: 'سياسة الإلغاء وعدم الاسترداد',
    intro:
      'توضح هذه السياسة أحكام الإلغاء وعدم الاسترداد لجميع خدماتنا ودوراتنا، وهي جزء لا يتجزأ من الشروط والأحكام. نرجو قراءتها بعناية قبل الدفع.',
    sections: [
      {
        h: 'القاعدة العامة: لا استرداد بعد الدفع',
        p: [
          'جميع المبالغ المدفوعة نهائية، ولا تُسترد نقدًا ولا رصيدًا، سواء كانت مقابل دورة أو جلسة أو ورشة أو خدمة بحثية أو استشارية أو باقة.',
          'ولا يُعدّ أي مما يلي سببًا للاسترداد: العدول عن الرأي بعد بدء الخدمة، أو التغيّب عن الجلسات أو التأخر عنها، أو عدم إكمال الدورة، أو تغيير الموضوع أو المشرف أو الجهة، أو تأخر العميل في تزويدنا بالمواد، أو عدم الحصول على نتيجة أكاديمية أو قبول نشر.',
          'ولا يُستثنى من هذه القاعدة إلا ما يوجبه النظام، وهو محصور في بند «الاستثناءات النظامية».',
        ],
      },
      { h: 'قبل الدفع', p: ['يمكنك رفض عرض السعر أو إلغاء طلبك دون أي مقابل في أي وقت قبل الدفع. ونرجو التأكد من تفاصيل الخدمة وموعدها وسعرها قبل إتمامه.'] },
      {
        h: 'بدء الخدمة وانتهاء حق الفسخ',
        p: [
          'يمنح نظام التجارة الإلكترونية العميل حق فسخ العقد خلال الأيام السبعة التالية لتاريخ التعاقد على الخدمة، ما دام لم يستخدمها ولم يستفد منها ولم يحصل على منفعة منها.',
          'وبموافقتك عند الدفع تطلب بدء الخدمة فورًا. وينتهي هذا الحق بمجرد استخدامك الخدمة أو انتفاعك بها، ومن ذلك: فتح محتوى الدورة أو موادها أو تسجيلاتها، أو حضور جلسة أو جزء منها، أو تسلّم أي جزء من المخرجات أو الملاحظات أو الاستشارة.',
          'ولا يسري حق الفسخ على ما يستثنيه النظام، ومنه المنتجات المُعدّة بناءً على طلب العميل أو وفق مواصفات حددها، ما لم يكن بها عيب أو كانت غير مطابقة لما اتُّفق عليه. ويتحمل العميل التكاليف الفعلية المترتبة على الفسخ في الحدود التي يجيزها النظام.',
        ],
      },
      {
        h: 'الاستثناءات النظامية',
        p: [
          'لا يُرد أي مبلغ إلا في الحالات التالية: (1) فسخ العقد خلال المهلة النظامية وقبل أي استخدام أو انتفاع، وفق البند السابق؛ (2) المبلغ المدفوع مكررًا أو بالخطأ، فيُرد الزائد؛ (3) عدم تنفيذ الشركة الخدمة لسبب لا يعود إلى العميل، فيُرد ما يقابل ما لم يُنفَّذ؛ (4) تأخر الشركة عن الموعد المتفق عليه، أو أكثر من خمسة عشر يومًا من تاريخ التعاقد إن لم يُتفق على موعد، إذا اختار العميل الفسخ، ما لم يكن التأخير بسبب العميل أو بسبب قوة قاهرة؛ (5) ما يوجبه نظام سارٍ لا يجوز الاتفاق على خلافه.',
          'وأي مبادرة طوعية من الشركة خارج هذه الحالات لا تُنشئ التزامًا ولا سابقة.',
        ],
      },
      { h: 'الجلسات والورش المباشرة', p: ['لا تُعوَّض الجلسة التي يتغيب عنها العميل. ويمكن للأفراد إعادة جدولة جلسة واحدة إذا أُبلغنا قبل موعدها بـ24 ساعة على الأقل، وفق التوفر. وإذا أجّلت الشركة جلسة أبلغتك بموعدها البديل.'] },
      {
        h: 'برامج الجهات والمؤسسات',
        p: [
          'تخضع برامج الجهات لأحكام الإلغاء الواردة في عرض السعر المعتمد أو العقد الموقّع، وتُقدَّم على هذه السياسة عند التعارض.',
          'وما لم ينص عرض السعر أو العقد على خلاف ذلك: لا تُسترد الدفعات المسددة عن أي مرحلة بدأ تنفيذها أو حُجز لها المدرّبون؛ ويجوز إعادة جدولة الجلسات وفق المهلة المحددة في الباقة أو عرض السعر (وفي حال عدم تحديدها: 7 أيام عمل قبل الموعد)؛ ولا تُعوَّض الجلسات التي تلغيها الجهة دون الالتزام بهذه المهلة.',
          'تُطبَّق المزايا المذكورة في الباقات (مثل احتساب قيمة الورشة التجريبية من برنامج لاحق خلال المدة المحددة) وفق شروطها، ولا تُستبدل بمبلغ نقدي.',
        ],
      },
      {
        h: 'تقديم طلب في حالة نظامية',
        p: [
          `أرسل طلبك إلى ${EMAIL} مع رقم الطلب أو الفاتورة وسبب الطلب. وإذا أخطأت في بيانات طلبك فأبلغنا خلال 24 ساعة من إرساله لتصحيحه، ما لم تكن قد استفدت من الخدمة.`,
          'عند ثبوت الاستحقاق يُعاد المبلغ خلال 14 يومًا بوسيلة الدفع نفسها. فإن تعذّر ذلك، كانقضاء المدة التي تسمح بها بوابة الدفع، فبتحويل بنكي إلى حساب باسم العميل.',
        ],
      },
      { h: 'الشكاوى', p: [`تُرسل الشكاوى إلى ${EMAIL} مع رقم الطلب ووصف المشكلة، وندرسها ونرد عليها كتابيًا. ولا يمنعك ذلك من اللجوء إلى الجهات المختصة.`] },
      { h: 'الاعتراض على المدفوعات لدى البنك', p: ['نرجو التواصل معنا أولًا قبل الاعتراض على أي عملية لدى البنك لنعالج الأمر مباشرة. وعند الاعتراض على عملية صحيحة بعد الانتفاع بالخدمة نقدّم للبنك ما يثبت موافقتك على هذه السياسة وتنفيذ الخدمة، ونحتفظ بحقنا في المطالبة بالمبلغ المستحق. ولا يمس ذلك حقك في الاعتراض على عملية لم تُجرها أو على مبلغ غير صحيح.'] },
      { h: 'التسليم', p: ['جميع خدماتنا تُقدَّم وتُسلَّم إلكترونيًا عبر المنصة أو البريد الإلكتروني أو واتساب، ولا توجد منتجات مادية أو شحن.'] },
      { h: 'الحقوق النظامية', p: ['لا يخلّ ما ورد في هذه السياسة بأي حق نظامي للمستهلك لا يجوز الاتفاق على خلافه.'] },
    ],
  },
  en: {
    title: 'Cancellation & No-Refund Policy',
    intro:
      'This policy sets out the cancellation and no-refund rules for all our services and courses and forms part of our Terms & Conditions. Please read it carefully before paying.',
    sections: [
      { h: 'General rule: no refunds after payment', p: ['All payments are final and are not refunded in cash or as credit, whether for a course, session, workshop, research or consulting service, or package.', 'None of the following is a ground for a refund: a change of mind after the service has started, missing or arriving late to sessions, not completing a course, a change of topic, supervisor or institution, your delay in providing materials, or not obtaining an academic result or acceptance for publication.', 'The only exceptions are those the law requires, listed exhaustively under “Statutory exceptions”.'] },
      { h: 'Before payment', p: ['You may decline a quote or cancel your request free of charge at any time before payment. Please check the service details, dates and price before paying.'] },
      { h: 'Start of service and end of the right to terminate', p: ['The E-Commerce Law gives the customer the right to terminate the contract within the seven days following the date of contracting for a service, provided they have not used it, benefited from it or obtained any advantage from it.', 'By your consent at payment you ask for the service to start immediately. That right ends as soon as you use or benefit from the service, including by: opening the course content, materials or recordings; attending all or part of a session; or receiving any part of the deliverables, remarks or consultation.', 'The right to terminate does not apply to what the law excludes, including products made at the customer’s request or to their specifications, unless defective or not as agreed. The customer bears the actual costs of termination to the extent the law allows.'] },
      { h: 'Statutory exceptions', p: ['An amount is returned only where: (1) the contract is terminated within the statutory period and before any use or benefit, as set out above; (2) an amount was paid twice or by mistake — the excess is returned; (3) the Company does not perform the service for a reason not attributable to the customer — the part not performed is returned; (4) the Company is late beyond the agreed date, or more than fifteen days after contracting if no date was agreed, and the customer chooses to terminate, unless the delay is due to the customer or to force majeure; (5) an applicable law that cannot be waived requires it.', 'Any voluntary gesture by the Company outside these cases creates no obligation or precedent.'] },
      { h: 'Live sessions & workshops', p: ['Missed sessions are not compensated. Individuals may reschedule one session with at least 24 hours’ notice, subject to availability. If the Company postpones a session, it will notify you of the new date.'] },
      { h: 'Organization programs', p: ['Organization programs follow the cancellation terms in the approved quote or signed contract, which prevail over this policy where they conflict.', 'Unless the quote or contract says otherwise: payments for any phase that has started or for which trainers were booked are not refunded; sessions may be rescheduled within the notice set in the package or quote (or, if none, 7 business days before the session); sessions the Organization cancels without that notice are not made up.', 'Package benefits (such as crediting a pilot workshop toward a later program within the stated period) apply on their stated terms and have no cash value.'] },
      { h: 'Making a request in a statutory case', p: [`Email ${EMAIL} with the request or invoice number and the reason. If you made a mistake in your order details, tell us within 24 hours of sending it so we can correct it, unless you have already benefited from the service.`, 'Once entitlement is established, the amount is returned within 14 days by the same payment method. If that is not possible, for example because the period allowed by the payment gateway has passed, it is returned by bank transfer to an account in the customer’s name.'] },
      { h: 'Complaints', p: [`Send complaints to ${EMAIL} with the request number and a description of the problem; we review them and reply in writing. This does not prevent you from going to the competent authorities.`] },
      { h: 'Payment disputes with your bank', p: ['Please contact us before disputing a transaction with your bank so that we can deal with it directly. If a valid transaction is disputed after the service was used, we will provide the bank with proof of your acceptance of this policy and of performance, and we reserve the right to claim the amount due. This does not affect your right to dispute a transaction you did not make or an incorrect amount.'] },
      { h: 'Delivery', p: ['All services are provided and delivered electronically via the platform, email or WhatsApp; there are no physical goods or shipping.'] },
      { h: 'Statutory rights', p: ['Nothing in this policy affects non-waivable statutory consumer rights.'] },
    ],
  },
}
