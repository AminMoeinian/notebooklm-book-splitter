import type { Language } from '../types';

export type PromptCategory =
  | 'chat'
  | 'slides'
  | 'audio'
  | 'video'
  | 'mindmap'
  | 'reports'
  | 'flashcards';

export type PromptAudience = 'both' | 'student' | 'professor';

export interface PromptTemplate {
  id: string;
  category: PromptCategory;
  audience: PromptAudience;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  text: Record<Language, string>;
}

export const promptTemplates: PromptTemplate[] = [
  // ==================== 1. CHAT & TUTOR ====================
  {
    id: 'chat-tutor',
    category: 'chat',
    audience: 'student',
    title: {
      fa: 'معلم خصوصی مرحله‌به‌مرحله (ضد خلاصه‌گویی)',
      en: 'Step-by-Step Private Tutor (Anti-Summary Mode)',
    },
    subtitle: {
      fa: 'برای مطالعه آهسته و عمیق یک فصل در Chat یا Configure Chat',
      en: 'For paced, deep study of a single chapter in Chat / Configure Chat',
    },
    text: {
      fa: 'نقش یک استاد دانشگاه و معلم خصوصی صبور را بازی کن. فقط بر اساس منبع انتخاب‌شده پیش برو. ابتدا این فصل را به زیربخش‌های کوتاه و منطقی تقسیم کن و فهرست آن‌ها را نشان بده. سپس فقط زیربخش اول را با جزئیات کامل، مثال‌های ملموس و زبان شفاف تدریس کن و در پایان یک سوال مفهومی از من بپرس. تا زمانی که خودم نگفته‌ام «بریم بخش بعدی»، هرگز سراغ زیربخش بعدی نرو.',
      en: 'Act as a patient university professor and tutor. Work strictly from the selected source. First break this chapter into short, logical sub-sections and show the outline. Then teach ONLY Sub-section 1 in depth with concrete examples, and end with one conceptual check-in question. Never move on until I explicitly say "next".',
    },
  },
  {
    id: 'chat-free-study',
    category: 'chat',
    audience: 'both',
    title: {
      fa: 'مطالعه آزاد و گفت‌وگوی فکری با نویسنده',
      en: 'Free Study & Intellectual Dialogue with the Author',
    },
    subtitle: {
      fa: 'مطالعه کنجکاوانه و عمیق بدون فشار امتحان',
      en: 'Curiosity-driven reading without exam pressure',
    },
    text: {
      fa: 'من این اثر را برای مطالعه آزاد و یادگیری عمیق می‌خوانم. این بخش را مثل یک گفت‌وگوی فکری جذاب برایم باز کن: ۱) نویسنده دقیقاً چه مسئله یا گره‌ای را می‌خواهد حل کند؟ ۲) شگفت‌انگیزترین یا متفاوت‌ترین ایده‌های این فصل چیست؟ ۳) این مفاهیم چه پیوندی با دنیای امروز دارند؟ در پایان ۳ مسیر جذاب برای ادامه گفت‌وگو پیشنهاد بده تا خودم انتخاب کنم کدام را عمیق‌تر باز کنیم.',
      en: 'I am reading this for curiosity-driven learning, not rote memorization. Walk me through this section like an engaging dialogue: 1) What core puzzle is the author solving? 2) What are the most original or surprising insights? 3) How do they connect to today’s world? End with 3 intriguing directions so I can choose where to dive deeper.',
    },
  },
  {
    id: 'chat-feynman',
    category: 'chat',
    audience: 'student',
    title: {
      fa: 'تکنیک فاینمن (توضیح شهودی در ۳ سطح)',
      en: 'Feynman Technique (3-Level Intuitive Mastery)',
    },
    subtitle: {
      fa: 'تبدیل اصطلاحات سنگین دانشگاهی به درک شهودی شفاف',
      en: 'Turns dense academic jargon into intuitive clarity',
    },
    text: {
      fa: 'مهم‌ترین مفاهیم و اصطلاحات تخصصی این بخش را استخراج کن و هر کدام را در سه سطح توضیح بده: الف) توضیح خیلی ساده و شهودی با یک مثال روزمره، ب) تعریف دقیق و علمی مطابق متن، پ) یک جمله کلیدی درباره اینکه کجا این مفهوم در عمل به کار می‌آید.',
      en: 'Extract the core technical concepts from this section and explain each at three levels: (a) an intuitive, jargon-free explanation with an everyday analogy, (b) the exact academic definition grounded in the text, and (c) one crisp sentence on where it applies in practice.',
    },
  },
  {
    id: 'chat-socratic',
    category: 'chat',
    audience: 'student',
    title: {
      fa: 'آزمون شفاهی سقراطی (سوال‌به‌سوال با نمره)',
      en: 'Socratic Oral Exam (One Question at a Time)',
    },
    subtitle: {
      fa: 'محک زدن تسلط واقعی قبل از کلاس، دفاع یا امتحان',
      en: 'Test real mastery before class, defense, or exams',
    },
    text: {
      fa: 'از این فصل از من آزمون شفاهی بگیر. هر بار فقط «یک سوال» بپرس (از مفهومی ساده شروع کن و کم‌کم تحلیلی‌تر شو). منتظر جواب من بمان؛ بعد از جوابم دقیق بگو کدام قسمت درست بود، کدام نکته از متن جا افتاد و نمره از ۱۰ بده، سپس سوال بعدی را بپرس.',
      en: 'Quiz me orally on this chapter. Ask ONLY ONE question at a time, progressing from foundational to analytical. Wait for my answer; then explain what I got right, what key nuance from the text I missed, score it out of 10, and ask the next question.',
    },
  },
  {
    id: 'chat-cross-chapter',
    category: 'chat',
    audience: 'professor',
    title: {
      fa: 'سنتز و مقایسه بین چند فصل / چند مقاله',
      en: 'Cross-Source Synthesis & Comparison',
    },
    subtitle: {
      fa: 'تیک ۲ یا چند منبع را همزمان بزنید تا ارتباط و تضادها را تحلیل کند',
      en: 'Check 2+ sources together to trace agreement, evolution, and tension',
    },
    text: {
      fa: 'فقط بر اساس منابع تیک‌خورده یک سنتز پژوهشی انجام بده: ۱) نقاط اشتراک و تکامل ایده‌ها بین این منابع چیست؟ ۲) کجاها با هم اختلاف دیدگاه، روش یا نتیجه دارند؟ ۳) اگر بخواهم یک بخش «مرور ادبیات (Literature Review)» دانشگاهی از ترکیب این منابع بنویسم، ساختار پیشنهادی و خط استدلال اصلی چه باید باشد؟',
      en: 'Perform a rigorous research synthesis across the checked sources: 1) Where do ideas converge or build upon one another? 2) Where do methods, assumptions, or conclusions diverge? 3) Propose a cohesive Literature Review narrative arc integrating all selected sources.',
    },
  },

  // ==================== 2. SLIDE DECK (CUSTOMIZE) ====================
  {
    id: 'slides-university-lecture',
    category: 'slides',
    audience: 'professor',
    title: {
      fa: '۱. اسلاید تدریس دانشگاهی عمیق (ویژه استاد)',
      en: '1. Deep University Lecture Deck (Professor Edition)',
    },
    subtitle: {
      fa: 'مناسب بخش Customize ابزار Slide Deck — دقیق، علمی و کلاس‌محور',
      en: 'For Slide Deck Customize — rigorous, structured, classroom-ready',
    },
    text: {
      fa: 'این فصل را به یک مجموعه اسلاید تدریس دانشگاهی دقیق و ساختاریافته تبدیل کن. به‌جای خلاصه‌گویی سطحی، ساختار منطقی نویسنده را حفظ کن: اسلاید ۱ اهداف یادگیری، اسلایدهای میانی شامل تعاریف دقیق، چارچوب‌های نظری، استدلال‌ها و مثال‌های کلیدی متن (هر اسلاید حداکثر ۴ بولت شفاف و خوانا)، و اسلاید پایانی شامل جمع‌بندی و ۲ سوال بحث کلاسی.',
      en: 'Turn this chapter into a rigorous university lecture deck. Avoid shallow summaries; preserve the author’s logical progression: Slide 1 learning objectives, core slides with exact definitions, theoretical frameworks, arguments, and concrete examples (max 4 crisp bullets/slide), and a closing slide with takeaways and 2 seminar discussion questions.',
    },
  },
  {
    id: 'slides-visual-diagrams',
    category: 'slides',
    audience: 'both',
    title: {
      fa: '۲. اسلاید بصری و نمودارمحور (جدول، فلوچارت، مقایسه)',
      en: '2. Visual & Diagram-First Slide Deck',
    },
    subtitle: {
      fa: 'کاهش متن طولانی و تاکید بر جداول مقایسه‌ای و فرآیندها',
      en: 'Replaces walls of text with tables, flows, and visual comparisons',
    },
    text: {
      fa: 'برای این بخش اسلایدهایی با طراحی بصری تمیز و کم‌متن بساز. تا جای ممکن به‌جای پاراگراف‌های متنی، از جداول مقایسه‌ای، نمودارهای فرآیندی (گام‌به‌گام) و مقایسه «مفهوم در برابر مثال» استفاده کن. هر اسلاید فقط یک ایده اصلی داشته باشد و تیتر هر اسلاید پیام کلیدی همان اسلاید را بیان کند.',
      en: 'Create a clean, visual-first slide deck with minimal text per slide. Wherever possible, use comparison tables, step-by-step process diagrams, and concept-vs-example layouts. Dedicate each slide to one core insight with a takeaway-driven headline.',
    },
  },
  {
    id: 'slides-deep-no-skip',
    category: 'slides',
    audience: 'professor',
    title: {
      fa: '۳. اسلاید عمیق بدون حذف زیربخش‌ها (مناسب فصل‌های مهم)',
      en: '3. Comprehensive Deep-Dive Deck (No Sub-Topics Skipped)',
    },
    subtitle: {
      fa: 'اختصاص ۲ اسلاید به هر زیرموضوع (مفهوم + مثال/داده)',
      en: 'Allocates 2 slides per sub-topic (theory + evidence/example)',
    },
    text: {
      fa: 'تمام زیربخش‌های این منبع را با جزئیات کامل و بدون حذف نکات فرعی مهم پوشش بده. برای هر زیربخش حداقل ۲ اسلاید اختصاص بده: اسلاید اول برای تبیین دقیق مفهوم و منطق آن، و اسلاید دوم برای شواهد، داده‌ها یا مثال‌های واقعی ذکرشده در متن. لحن علمی و دانشگاهی باشد.',
      en: 'Cover every sub-section thoroughly without dropping important nuances. Dedicate at least 2 slides per sub-section: Slide A explaining the core concept and logic, and Slide B presenting the evidence, data, or concrete example from the text.',
    },
  },
  {
    id: 'slides-student-seminar',
    category: 'slides',
    audience: 'student',
    title: {
      fa: '۴. اسلاید ارائه سمینار، ژورنال کلاب و دفاع پژوهشی',
      en: '4. Seminar, Journal Club & Thesis Defense Deck',
    },
    subtitle: {
      fa: 'ساختار استاندارد ارائه پژوهشی برای دانشجویان ارشد و دکتری',
      en: 'Standard academic presentation arc for grad students & researchers',
    },
    text: {
      fa: 'این منبع را به یک ارائه سمیناری حرفه‌ای تبدیل کن با این ترتیب: ۱) طرح مسئله و اهمیت پژوهشی، ۲) چارچوب نظری و روش‌شناسی، ۳) یافته‌ها یا استدلال‌های کلیدی، ۴) نقد علمی، محدودیت‌ها و شکاف‌های پژوهشی، ۵) جمع‌بندی و پیشنهاد برای پژوهش آینده. متن اسلایدها موجز و آماده ارائه شفاهی باشد.',
      en: 'Build a polished research seminar deck following this structure: 1) Problem statement & significance, 2) Theoretical framework & methodology, 3) Core findings/arguments, 4) Critical evaluation & limitations, 5) Conclusions & future research directions. Keep copy concise for live delivery.',
    },
  },
  {
    id: 'slides-storytelling',
    category: 'slides',
    audience: 'both',
    title: {
      fa: '۵. اسلاید روایت‌محور و جذاب (برای کارگاه و مطالعه آزاد)',
      en: '5. Story-Driven & Engaging Narrative Deck',
    },
    subtitle: {
      fa: 'شروع با یک سوال چالشی و چیدن ایده‌ها مثل قطعات پازل',
      en: 'Opens with a compelling hook and builds insights like a story',
    },
    text: {
      fa: 'محتوای این فصل را به شکل یک روایت جذاب و پیوسته در اسلایدها بچین؛ از یک سوال یا مثال کنجکاوی‌برانگیز از دل متن شروع کن، چالش اصلی را نشان بده، ایده‌های کلیدی فصل را قدم‌به‌قدم رونمایی کن و با یک جمع‌بندی کاربردی و ماندگار تمام کن.',
      en: 'Craft a narrative-driven deck: open with an intriguing question or real example from the text, frame the central tension, reveal key insights step by step, and close with a memorable, actionable takeaway.',
    },
  },
  {
    id: 'slides-exam-cheatsheet',
    category: 'slides',
    audience: 'student',
    title: {
      fa: '۶. اسلاید جمع‌بندی و مرور طلایی شب امتحان',
      en: '6. High-Yield Exam Review & Cheat-Sheet Deck',
    },
    subtitle: {
      fa: 'تعاریف، تمایزها، قوانین مهم و نکات پرتکرار امتحانی',
      en: 'Key definitions, distinctions, formulas, and must-know exam cues',
    },
    text: {
      fa: 'یک مجموعه اسلاید جمع‌بندی سریع برای مرور قبل از امتحان بساز: تمرکز روی تعاریف کلیدی، تفاوت بین مفاهیم مشابه که معمولاً قاطی می‌شوند، مراحل یا قواعد اصلی، مثال‌های شاخص متن، و یک اسلاید پایانی «نکات طلایی که حتماً باید به خاطر بسپارید».',
      en: 'Build a high-yield exam review deck focusing on core definitions, distinctions between easily confused terms, essential rules/steps, canonical examples from the text, and a closing "Must-Remember Golden Points" slide.',
    },
  },

  // ==================== 3. AUDIO OVERVIEW (PODCAST) ====================
  {
    id: 'audio-deep-walkthrough',
    category: 'audio',
    audience: 'both',
    title: {
      fa: 'پادکست آموزشی عمیق و ساختاریافته',
      en: 'Deep Structured Academic Walkthrough',
    },
    subtitle: {
      fa: 'قابل استفاده در بخش Customize ابزار Audio Overview',
      en: 'Paste into NotebookLM Audio Overview Customize',
    },
    text: {
      fa: 'این فصل را به شکل یک گفت‌وگوی آموزشی عمیق و ساختاریافته توضیح دهید. به‌جای گذر سریع، اصطلاحات تخصصی را به زبان ساده باز کنید، مثال‌های اصلی کتاب را مرور کنید و در پایان ۳ نکته کلیدی که شنونده باید به خاطر بسپارد را جمع‌بندی کنید.',
      en: 'Deliver a thorough, structured academic walkthrough of this chapter. Unpack technical terms in plain language, walk through the author’s main examples, and conclude with 3 key takeaways every listener should remember.',
    },
  },
  {
    id: 'audio-debate',
    category: 'audio',
    audience: 'professor',
    title: {
      fa: 'پادکست مناظره علمی و نقد دوطرفه',
      en: 'Critical Academic Debate (Two Perspectives)',
    },
    subtitle: {
      fa: 'چالش کشیدن استدلال‌های فصل برای تعمیق تفکر انتقادی',
      en: 'Constructive two-sided debate probing assumptions and limits',
    },
    text: {
      fa: 'درباره ایده‌های اصلی این فصل یک مناظره علمی و محترمانه بسازید: یکی از گویندگان از منطق، شواهد و نوآوری نویسنده دفاع کند و دیگری با سوالات چالشی، پیش‌فرض‌ها، محدودیت‌ها و موارد نقض احتمالی آن را در دنیای واقعی به چالش بکشد.',
      en: 'Host a constructive academic debate on this chapter: one host champions the author’s evidence and contributions while the other probes hidden assumptions, edge cases, methodological limits, and real-world counterexamples.',
    },
  },
  {
    id: 'audio-preclass',
    category: 'audio',
    audience: 'student',
    title: {
      fa: 'پادکست آمادگی ۱۰ دقیقه‌ای قبل از کلاس',
      en: '10-Minute Pre-Class Warmup Briefing',
    },
    subtitle: {
      fa: 'مرور سریع در مسیر دانشگاه برای آمادگی کامل سر کلاس',
      en: 'Commute-friendly briefing to walk into class prepared',
    },
    text: {
      fa: 'این پادکست برای دانشجویی است که ۱۰ دقیقه دیگر سر کلاس این فصل می‌نشیند. یک نقشه راه شفاف از موضوع اصلی، ۵ کلیدواژه‌ای که استاد حتماً در کلاس به آن‌ها اشاره می‌کند و ۲ سوال هوشمندانه که دانشجو می‌تواند در کلاس بپرسد ارائه دهید.',
      en: 'Tailor this for a student walking into class in 10 minutes: give a crisp roadmap of the main thesis, 5 terms the professor is sure to highlight, and 2 insightful questions the student can ask during discussion.',
    },
  },
  {
    id: 'audio-methodology',
    category: 'audio',
    audience: 'professor',
    title: {
      fa: 'پادکست کالبدشکافی روش‌شناسی پژوهش (ویژه مقالات)',
      en: 'Research Methodology Deep-Dive Podcast',
    },
    subtitle: {
      fa: 'تحلیل طراحی پژوهش، داده‌ها، روایی و اعتبار یافته‌ها',
      en: 'Dissects research design, data, validity, and limitations',
    },
    text: {
      fa: 'به‌جای تمرکز صرف روی مقدمه، این پادکست را روی روش‌شناسی (Methodology) و یافته‌های این منبع متمرکز کنید: چطور داده‌ها جمع‌آوری و تحلیل شده‌اند؟ چرا نویسنده این روش را انتخاب کرده؟ نقاط قوت روش‌شناختی و محدودیت‌های تعمیم‌پذیری نتایج چیست؟',
      en: 'Focus this audio overview deeply on the methodology and empirical findings: how data was gathered and analyzed, why this design was chosen, methodological strengths, and constraints on generalizability.',
    },
  },

  // ==================== 4. VIDEO OVERVIEW ====================
  {
    id: 'video-concept-explainer',
    category: 'video',
    audience: 'both',
    title: {
      fa: 'ویدیوی آموزشی تشریح مفاهیم کلیدی (بصری و روان)',
      en: 'Visual Concept Explainer Video Overview',
    },
    subtitle: {
      fa: 'قابل استفاده در بخش Customize ابزار Video Overview',
      en: 'Paste into NotebookLM Video Overview Customize',
    },
    text: {
      fa: 'این فصل را به یک ویدیوی آموزشی شفاف و بصری تبدیل کن که روی توضیح قدم‌به‌قدم مهم‌ترین مفاهیم و مدل‌های متن تمرکز دارد. از تمثیل‌های ملموس، مقایسه بصری مفاهیم کلیدی و جمع‌بندی منظم در پایان استفاده کن تا مخاطب بدون خستگی موضوع را عمیق درک کند.',
      en: 'Focus this Video Overview on a crystal-clear visual walkthrough of the chapter’s core models and concepts. Emphasize concrete analogies, side-by-side visual comparisons, and a structured recap at the end.',
    },
  },
  {
    id: 'video-timeline-process',
    category: 'video',
    audience: 'professor',
    title: {
      fa: 'ویدیوی سیر تحول تاریخی یا فرآیند گام‌به‌گام',
      en: 'Step-by-Step Process or Historical Evolution Video',
    },
    subtitle: {
      fa: 'مناسب مباحث فرآیندی، الگوریتم‌ها، تاریخچه نظریه‌ها و چرخه‌ها',
      en: 'Ideal for workflows, algorithms, theory evolution, and timelines',
    },
    text: {
      fa: 'روایت ویدیو را بر پایه ترتیب زمانی یا مراحل فرآیند موجود در این فصل بچین: از نقطه شروع و مسئله اولیه آغاز کن، هر مرحله یا نقطه عطف را با علت و معلولش نشان بده و در پایان تصویر کلی کل سیستم یا مسیر را یکجا نمایش بده.',
      en: 'Structure this Video Overview as a clear chronological or step-by-step sequence: start from the initial problem, highlight each stage or turning point with cause-and-effect links, and close with the complete big-picture system.',
    },
  },
  {
    id: 'video-lecture-trailer',
    category: 'video',
    audience: 'professor',
    title: {
      fa: 'ویدیوی معرفی جلسه درس (برای ارسال به دانشجویان قبل از کلاس)',
      en: 'Flipped-Classroom Pre-Lecture Teaser Video',
    },
    subtitle: {
      fa: 'آماده‌سازی و ایجاد انگیزه در دانشجویان پیش از تدریس کلاسی',
      en: 'Engages students before class in a flipped-classroom model',
    },
    text: {
      fa: 'این ویدیو را به عنوان پیش‌نمایش جذاب جلسه آینده کلاس دانشگاهی بساز: چرا این مبحث اهمیت دارد؟ چه ۳ سوال کلیدی قرار است در این فصل پاسخ داده شود؟ و دانشجویان هنگام مطالعه متن باید به کدام بخش‌ها بیشترین دقت را داشته باشند؟',
      en: 'Frame this Video Overview as an engaging pre-lecture teaser for university students: why this topic matters, the 3 central questions this chapter answers, and what to watch closely while reading.',
    },
  },

  // ==================== 5. MIND MAP ====================
  {
    id: 'mindmap-theory-tree',
    category: 'mindmap',
    audience: 'both',
    title: {
      fa: 'نقشه ذهنی سلسله‌مراتبی نظریه‌ها و مفاهیم',
      en: 'Hierarchical Theory & Concept Mind Map',
    },
    subtitle: {
      fa: 'ساختار درختی کامل از موضوع اصلی تا زیرشاخه‌ها و مثال‌ها',
      en: 'Full tree from core theme down to sub-concepts and examples',
    },
    text: {
      fa: 'یک نقشه ذهنی ساختاریافته و سلسله‌مراتبی از این فصل بساز که شاخه‌های اصلی آن شامل «مسئله محوری»، «مفاهیم و تعاریف کلیدی»، «نظریه‌ها/مدل‌ها»، «شواهد و مثال‌ها» و «نتیجه‌گیری‌ها» باشد و زیرشاخه‌ها با کلیدواژه‌های دقیق متن مشخص شوند.',
      en: 'Organize a clean hierarchical Mind Map of this chapter with primary branches for Core Problem, Key Definitions, Theories/Models, Evidence/Examples, and Conclusions, using exact terminology from the source.',
    },
  },
  {
    id: 'mindmap-cause-effect',
    category: 'mindmap',
    audience: 'professor',
    title: {
      fa: 'نقشه استدلال، علت و معلول و روابط بین متغیرها',
      en: 'Argument Structure & Cause-Effect Relationship Map',
    },
    subtitle: {
      fa: 'نشان دادن نحوه اثبات ادعاها و ارتباط متغیرهای پژوهشی',
      en: 'Shows how claims, variables, and evidence logically link',
    },
    text: {
      fa: 'روابط علی و معلولی و زنجیره استدلال نویسنده را در این فصل به صورت یک نقشه مفهومی دقیق ترسیم کن: هر ادعای اصلی به چه متغیرها، عوامل زمینه‌ای، مکانیزم‌ها و پیامدهایی متصل است؟',
      en: 'Map the author’s causal chains and argument logic in this chapter: connect each core claim to its underlying factors, mechanisms, supporting evidence, and resulting outcomes.',
    },
  },
  {
    id: 'mindmap-research-gaps',
    category: 'mindmap',
    audience: 'professor',
    title: {
      fa: 'نقشه شکاف‌های پژوهشی و ایده‌های پایان‌نامه / مقاله',
      en: 'Research Gaps & Future Directions Map',
    },
    subtitle: {
      fa: 'استخراج سوالات بی‌پاسخ و مسیرهای تحقیقاتی جدید از دل متن',
      en: 'Surfaces unanswered questions and thesis/paper opportunities',
    },
    text: {
      fa: 'بر اساس این منبع، نقشه شکاف‌های پژوهشی و فرصت‌های تحقیق آینده را ترسیم کن: چه موضوعاتی کامل حل شده‌اند، چه محدودیت‌هایی باقی مانده و چه سوالات پژوهشی تازه‌ای برای مقاله یا پایان‌نامه می‌توان از این فصل استخراج کرد؟',
      en: 'Map the established knowledge versus open research gaps in this source: what is settled, what limitations remain, and what concrete research questions can inspire a new paper or thesis.',
    },
  },

  // ==================== 6. REPORTS & STUDY GUIDE ====================
  {
    id: 'report-briefing',
    category: 'reports',
    audience: 'both',
    title: {
      fa: 'گزارش جامع دانشگاهی و واژه‌نامه تخصصی (Briefing Doc)',
      en: 'Academic Briefing Doc & Technical Glossary',
    },
    subtitle: {
      fa: 'مناسب ابزار Reports / Study Guide — جامع، دقیق و قابل استناد',
      en: 'For NotebookLM Reports / Study Guide — thorough and citable',
    },
    text: {
      fa: 'یک گزارش علمی ساختاریافته از این فصل تدوین کن شامل: ۱) چکیده تحلیلی (Executive Summary)، ۲) تشریح دقیق استدلال‌ها و بخش‌های کلیدی با ارجاع به متن، ۳) واژه‌نامه تخصصی تمام اصطلاحات مهم با تعریف دقیق، و ۴) جدول جمع‌بندی نکات کلیدی.',
      en: 'Produce a structured academic briefing report for this chapter containing: 1) Analytical executive summary, 2) Detailed breakdown of key arguments grounded in the text, 3) Complete technical glossary with exact definitions, and 4) Summary takeaway matrix.',
    },
  },
  {
    id: 'report-critique',
    category: 'reports',
    audience: 'professor',
    title: {
      fa: 'نقد علمی و ارزیابی داوری (Peer-Review Style Critique)',
      en: 'Peer-Review Style Critical Evaluation Report',
    },
    subtitle: {
      fa: 'بررسی نقاط قوت، پیش‌فرض‌های پنهان و محدودیت‌های متن',
      en: 'Audits thesis strength, hidden assumptions, and blind spots',
    },
    text: {
      fa: 'یک گزارش نقد علمی به سبک داوری ژورنال (Peer Review) از این فصل بنویس: ۱) ادعای محوری و نوآوری نویسنده، ۲) ارزیابی استحکام شواهد و روش‌شناسی، ۳) پیش‌فرض‌های پنهان و نقاط ضعف یا محدودیت‌های احتمالی متن، ۴) پیشنهادهایی برای تکمیل یا به‌روزرسانی بحث.',
      en: 'Write a peer-review style critical report on this chapter: 1) Central thesis and originality, 2) Audit of evidence and methodological rigor, 3) Hidden assumptions and potential limitations, and 4) Constructive directions to strengthen or extend the work.',
    },
  },
  {
    id: 'report-exam-bank',
    category: 'reports',
    audience: 'professor',
    title: {
      fa: 'بانک سوال امتحانی دانشگاهی با پاسخنامه و بارم (ویژه استاد)',
      en: 'University Exam Bank with Grading Rubric (Professor)',
    },
    subtitle: {
      fa: 'سوال تستی مفهومی + تشریحی کوتاه + تحلیلی ارشد با کلید',
      en: 'Conceptual MCQs + short-answer + analytical essay rubric',
    },
    text: {
      fa: 'به عنوان دستیار آموزشی استاد، یک بانک سوال استاندارد از این فصل طراحی کن: الف) ۶ سوال چهارگزینه‌ای مفهومی (نه حفظی) با توضیح علت درستی گزینه صحیح و دلیل نادرستی گزینه‌های انحرافی، ب) ۴ سوال تشریحی کوتاه، پ) ۲ سوال تحلیلی/انتقادی به‌همراه راهنمای نمره‌دهی (Rubric) برای تصحیح.',
      en: 'As a university teaching assistant, build an exam bank from this chapter: (a) 6 conceptual multiple-choice questions with rationales for correct and distractor options, (b) 4 short-answer questions, and (c) 2 analytical essay questions with a concise grading rubric.',
    },
  },
  {
    id: 'report-case-study',
    category: 'reports',
    audience: 'professor',
    title: {
      fa: 'گزارش مطالعه موردی (Case Study) و تمرین کلاسی',
      en: 'Applied Classroom Case Study & Teaching Notes',
    },
    subtitle: {
      fa: 'تبدیل تئوری فصل به ۲ سناریوی واقعی برای تمرین دانشجویان',
      en: 'Translates chapter theory into 2 realistic classroom cases',
    },
    text: {
      fa: 'بر اساس چارچوب‌های نظری این فصل، ۲ مطالعه موردی (Case Study) واقع‌گرایانه برای کلاس دانشگاهی بنویس. برای هر مورد شامل: شرح موقعیت، چالش اصلی، ۳ سوال تحلیلی برای بحث گروهی دانشجویان و راهنمای حل مسئله برای استاد بر اساس مفاهیم دقیق همین فصل.',
      en: 'Design 2 realistic classroom case studies grounded in this chapter’s frameworks. For each case include: scenario background, core dilemma, 3 analytical group-discussion questions, and an instructor solution guide citing this chapter.',
    },
  },

  // ==================== 7. FLASHCARDS & QUIZ ====================
  {
    id: 'flashcards-active-recall',
    category: 'flashcards',
    audience: 'student',
    title: {
      fa: 'فلش‌کارت‌های مرور فعال (Active Recall) با تمرکز روی مفاهیم سخت',
      en: 'High-Yield Active Recall Flashcards',
    },
    subtitle: {
      fa: 'مناسب ابزار Flashcards — کوتاه، دقیق و ضد فراموشی',
      en: 'For NotebookLM Flashcards — concise, conceptual, retention-focused',
    },
    text: {
      fa: 'روی سخت‌ترین مفاهیم، تعاریف دقیق، تفاوت بین اصطلاحات مشابه و قوانین کلیدی این فصل تمرکز کن و فلش‌کارت‌هایی بساز که روی کارت یک سوال مفهومی کوتاه باشد و پشت کارت پاسخ دقیق، شفاف و حداکثر ۲ جمله‌ای مطابق متن.',
      en: 'Focus on the trickiest concepts, exact definitions, distinctions between similar terms, and core principles in this chapter. Make each flashcard front a sharp conceptual prompt and the back a crisp 1–2 sentence grounded answer.',
    },
  },
  {
    id: 'flashcards-quiz-conceptual',
    category: 'flashcards',
    audience: 'student',
    title: {
      fa: 'کوییز مفهومی و سناریومحور (نه صرفاً حفظی)',
      en: 'Scenario-Based Conceptual Quiz',
    },
    subtitle: {
      fa: 'مناسب ابزار Quiz — سنجش درک عمیق و کاربرد عملی مفاهیم',
      en: 'For NotebookLM Quiz — tests real comprehension and application',
    },
    text: {
      fa: 'سوالات آزمون را به جای حفظ کردن جملات کتاب، بر اساس درک عمیق، کاربرد در سناریوهای جدید و مقایسه مفاهیم طراحی کن. گزینه‌های انحرافی منطقی باشند و برای هر پاسخ توضیح کوتاه آموزشی از متن ارائه بده.',
      en: 'Design quiz questions around deep comprehension, novel application scenarios, and conceptual comparisons rather than verbatim trivia. Use plausible distractors and provide concise grounded explanations for every answer.',
    },
  },
  {
    id: 'flashcards-misconceptions',
    category: 'flashcards',
    audience: 'both',
    title: {
      fa: 'آزمون تشخیص دام‌های مفهومی و اشتباهات رایج',
      en: 'Misconceptions & Conceptual Traps Drill',
    },
    subtitle: {
      fa: 'شناسایی و اصلاح سوءبرداشت‌های پرتکرار دانشجویان',
      en: 'Targets and corrects the most frequent learner misunderstandings',
    },
    text: {
      fa: 'سوالات و فلش‌کارت‌ها را روی رایج‌ترین اشتباهات و سوءبرداشت‌هایی متمرکز کن که دانشجویان معمولاً در این فصل دچار آن می‌شوند؛ در هر مورد نشان بده چرا تصور رایج غلط است و توضیح دقیق علمی مطابق متن چیست.',
      en: 'Focus questions and cards on the most common misconceptions students fall into in this chapter; clearly contrast the common trap with the accurate explanation grounded in the source.',
    },
  },
];
