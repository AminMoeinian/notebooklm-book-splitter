import type { Language } from '../types';

export type PromptCategory = 'study' | 'analysis' | 'questions' | 'slides' | 'audio';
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
  // ==================== 1. GRADUAL & FREE STUDY ====================
  {
    id: 'study-tutor',
    category: 'study',
    audience: 'student',
    title: {
      fa: 'معلم خصوصی مرحله‌به‌مرحله (ضد خلاصه‌گویی)',
      en: 'Step-by-Step Private Tutor (Anti-Summary Mode)',
    },
    subtitle: {
      fa: 'مناسب برای مطالعه آهسته و عمیق یک فصل در چت NotebookLM',
      en: 'Ideal for paced, deep reading of one chapter in NotebookLM Chat',
    },
    text: {
      fa: 'نقش یک استاد دانشگاه و معلم خصوصی صبور را بازی کن. فقط بر اساس منبع انتخاب‌شده پیش برو. ابتدا این فصل را به زیربخش‌های کوتاه و منطقی تقسیم کن و فهرست آن‌ها را نشان بده. سپس فقط زیربخش اول را با جزئیات کامل، مثال‌های ملموس و زبان شفاف تدریس کن و در پایان یک سوال مفهومی از من بپرس. تا زمانی که خودم نگفته‌ام «بریم بخش بعدی»، هرگز سراغ زیربخش بعدی نرو.',
      en: 'Act as a patient university professor and private tutor. Work strictly from the selected source. First, break this chapter into short, logical sub-sections and show me the outline. Then teach ONLY Sub-section 1 in full depth with concrete examples, and end with one conceptual question for me. Never move to the next sub-section until I explicitly say "next".',
    },
  },
  {
    id: 'study-free-reading',
    category: 'study',
    audience: 'both',
    title: {
      fa: 'مطالعه آزاد و کاوشگرانه (گفت‌وگوی فکری با کتاب)',
      en: 'Free Study & Exploratory Dialogue with the Book',
    },
    subtitle: {
      fa: 'برای مطالعه آزاد بدون فشار امتحان — عمیق، جذاب و مکالمه‌محور',
      en: 'For curiosity-driven reading without exam pressure — engaging and conversational',
    },
    text: {
      fa: 'من این کتاب را برای مطالعه آزاد و یادگیری عمیق می‌خوانم، نه برای حفظ کردن. این فصل را مثل یک گفت‌وگوی فکری جذاب برایم باز کن: ۱) نویسنده دقیقاً چه مسئله یا دغدغه‌ای را می‌خواهد حل کند؟ ۲) شگفت‌انگیزترین یا متفاوت‌ترین ایده‌های این فصل چیست؟ ۳) این مفاهیم چه ربطی به زندگی واقعی یا دنیای امروز دارند؟ در پایان ۳ مسیر جذاب برای ادامه گفت‌وگو پیشنهاد بده تا خودم انتخاب کنم کدام را عمیق‌تر باز کنیم.',
      en: 'I am reading this book for free, curiosity-driven learning rather than rote memorization. Walk me through this chapter like an engaging intellectual conversation: 1) What core problem or puzzle is the author trying to solve? 2) What are the most surprising or original ideas here? 3) How do these ideas connect to real life today? End by proposing 3 fascinating threads we can explore deeper so I can pick where to go next.',
    },
  },
  {
    id: 'study-feynman',
    category: 'study',
    audience: 'student',
    title: {
      fa: 'تکنیک فاینمن (توضیح شهودی و ساده مفاهیم پیچیده)',
      en: 'Feynman Technique (Intuitive Plain-Language Mastery)',
    },
    subtitle: {
      fa: 'تبدیل مفاهیم سنگین دانشگاهی به بیان ساده و قابل درک',
      en: 'Turns dense academic concepts into crystal-clear intuition',
    },
    text: {
      fa: 'مهم‌ترین مفاهیم و اصطلاحات تخصصی این فصل را استخراج کن. هر مفهوم را در سه سطح توضیح بده: الف) توضیح خیلی ساده و شهودی با یک مثال روزمره (به سبک ریچارد فاینمن)، ب) تعریف دقیق و علمی مطابق متن کتاب، پ) یک جمله کوتاه برای اینکه بفهمیم کجا این مفهوم کاربرد دارد.',
      en: 'Extract the core concepts and technical terms from this chapter. Explain each one at three levels: (a) an intuitive, jargon-free explanation with an everyday analogy (Feynman style), (b) the exact academic definition grounded in the text, and (c) one sentence explaining when and why this concept matters in practice.',
    },
  },
  {
    id: 'study-active-recall',
    category: 'study',
    audience: 'student',
    title: {
      fa: 'برنامه مرور فعال و تثبیت در حافظه بلندمدت',
      en: 'Active Recall & Long-Term Retention Sheet',
    },
    subtitle: {
      fa: 'تبدیل فصل به فلش‌کارت‌های مفهومی و نکات کلیدی مرور',
      en: 'Turns the chapter into high-yield recall prompts and memory anchors',
    },
    text: {
      fa: 'بر اساس این فصل، یک بسته مرور فعال (Active Recall) بساز: ۱) ۱۰ سوال کوتاه «سوال و پاسخ» به سبک فلش‌کارت (پاسخ‌ها دقیق ولی موجز باشند)، ۲) فهرست ۵ خطای رایجی که هنگام مرور این مبحث فراموش یا اشتباه می‌شوند، ۳) یک چک‌لیست ۵ موردی که اگر بتوانم از حفظ توضیح دهم یعنی این فصل را کامل یاد گرفته‌ام.',
      en: 'Create an Active Recall study pack for this chapter: 1) 10 concise flashcard-style Q&A pairs grounded in the text, 2) 5 common points that learners frequently confuse or forget, and 3) a 5-item mastery checklist of ideas I should be able to explain from memory.',
    },
  },

  // ==================== 2. ANALYSIS & RESEARCH ====================
  {
    id: 'analysis-critique',
    category: 'analysis',
    audience: 'professor',
    title: {
      fa: 'تحلیل نقادانه و بررسی استدلال نویسنده',
      en: 'Critical Academic Analysis & Argument Audit',
    },
    subtitle: {
      fa: 'مناسب اساتید، دانشجویان ارشد/دکتری و پژوهشگران',
      en: 'Built for professors, graduate students, and researchers',
    },
    text: {
      fa: 'یک تحلیل نقادانه و دانشگاهی از این فصل ارائه بده: ۱) ادعای اصلی (Thesis) و پیش‌فرض‌های پنهان نویسنده چیست؟ ۲) نویسنده از چه شواهد، داده‌ها یا روش‌هایی برای اثبات ادعایش استفاده کرده؟ ۳) نقاط قوت استدلال و محدودیت‌ها یا شکاف‌های احتمالی متن کدامند؟ برای هر نکته به بخش یا مفهوم دقیق داخل متن ارجاع بده.',
      en: 'Provide a rigorous academic critique of this chapter: 1) What is the author’s central thesis and what underlying assumptions does it rely on? 2) What evidence, data, or methodology supports the argument? 3) What are the strongest contributions and potential limitations or blind spots? Cite specific passages or concepts from the source.',
    },
  },
  {
    id: 'analysis-concept-map',
    category: 'analysis',
    audience: 'both',
    title: {
      fa: 'نقشه مفهومی و ماتریس ارتباط نظریه‌ها',
      en: 'Concept Map & Theoretical Relationship Matrix',
    },
    subtitle: {
      fa: 'دیدن ساختار درختی و ارتباط بین مفاهیم فصل در یک نگاه',
      en: 'See the hierarchical structure and relationships between ideas at a glance',
    },
    text: {
      fa: 'ساختار منطقی این فصل را به شکل یک نقشه مفهومی متنی (ساختار درختی) رسم کن. سپس یک جدول مقایسه‌ای بساز که نظریه‌ها، مدل‌ها یا مفاهیم کلیدی این فصل را از نظر «تعریف»، «کاربرد»، «مزایا/ویژگی‌ها» و «تفاوت با بقیه» کنار هم مقایسه کند.',
      en: 'Map the logical architecture of this chapter as a structured hierarchical outline. Then create a comparison table placing the chapter’s key theories, models, or frameworks side by side across: Definition, Core Mechanism, Best Use Case, and Key Differences.',
    },
  },
  {
    id: 'analysis-cross-chapter',
    category: 'analysis',
    audience: 'both',
    title: {
      fa: 'مقایسه تطبیقی بین دو یا چند فصل (تیک ۲ فصل را بزنید)',
      en: 'Cross-Chapter Synthesis (Check 2+ Chapters)',
    },
    subtitle: {
      fa: 'تیک دو فصل را همزمان بزنید تا پیوند و تکامل ایده‌ها را تحلیل کند',
      en: 'Check two or more chapter sources together to trace how ideas evolve',
    },
    text: {
      fa: 'فقط بر اساس فصل‌های انتخاب‌شده، یک تحلیل تطبیقی انجام بده: ۱) مفاهیم فصل اول چطور در فصل بعدی تکامل پیدا کرده‌اند یا به چالش کشیده شده‌اند؟ ۲) چه اصطلاحات یا موضوعات مشترکی بین آن‌ها وجود دارد؟ ۳) اگر بخواهم یک مقاله یا ارائه ترکیبی از هر دو فصل بدهم، خط فکری (Narrative) اصلی چه باید باشد؟',
      en: 'Using only the currently checked chapters, perform a cross-chapter synthesis: 1) How do ideas from the earlier chapter evolve, deepen, or get challenged in the later chapter? 2) What recurring themes or concepts bridge them? 3) If I were to give one unified lecture or paper combining both, what should the central narrative arc be?',
    },
  },
  {
    id: 'analysis-case-study',
    category: 'analysis',
    audience: 'professor',
    title: {
      fa: 'طراحی سناریو و مطالعه موردی (Case Study) برای کلاس',
      en: 'Classroom Case Study & Real-World Application',
    },
    subtitle: {
      fa: 'تبدیل مباحث تئوری فصل به تمرین عملی و سناریوی کلاسی',
      en: 'Turns theoretical chapters into applied classroom case studies',
    },
    text: {
      fa: 'بر اساس چارچوب‌های تئوری این فصل، ۲ مطالعه موردی (Case Study) واقع‌گرایانه و کاربردی برای کلاس دانشگاهی طراحی کن. برای هر سناریو شامل: شرح موقعیت، چالش اصلی، ۳ سوال تحلیلی برای دانشجویان، و راهنمای حل مسئله برای استاد بر اساس مفاهیم دقیق همین فصل.',
      en: 'Based on the theoretical frameworks in this chapter, design 2 realistic classroom case studies. For each case, provide: the scenario context, the core dilemma, 3 analytical questions for students, and an instructor’s solution guide grounded strictly in this chapter’s concepts.',
    },
  },

  // ==================== 3. QUESTIONS & ASSESSMENT ====================
  {
    id: 'questions-exam-bank',
    category: 'questions',
    audience: 'professor',
    title: {
      fa: 'بانک سوال امتحانی دانشگاهی (ویژه اساتید)',
      en: 'University Exam Bank Generator (Professor Mode)',
    },
    subtitle: {
      fa: 'طراحی سوال تستی، تشریحی و تحلیلی به‌همراه کلید و بارم‌بندی',
      en: 'Generates MCQs, short-answer, and essay questions with grading rubric',
    },
    text: {
      fa: 'به عنوان دستیار آموزشی استاد دانشگاه، از این فصل یک بانک سوال استاندارد طراحی کن شامل: الف) ۵ سوال چهارگزینه‌ای مفهومی (نه حفظی) با توضیح علت درستی گزینه صحیح، ب) ۳ سوال تشریحی کوتاه، پ) ۲ سوال تحلیلی/انتقادی در سطح کارشناسی ارشد به‌همراه نکات کلیدی پاسخنامه برای تصحیح.',
      en: 'Acting as a university teaching assistant, build an exam question bank from this chapter: (a) 5 conceptual multiple-choice questions (not rote trivia) with explanations for the correct answer, (b) 3 concise short-answer questions, and (c) 2 graduate-level analytical essay questions with a concise grading rubric.',
    },
  },
  {
    id: 'questions-socratic',
    category: 'questions',
    audience: 'student',
    title: {
      fa: 'آزمون شفاهی سقراطی (سوال‌به‌سوال با بازخورد)',
      en: 'Interactive Socratic Quiz (One Question at a Time)',
    },
    subtitle: {
      fa: 'بهترین روش محک زدن خودتان قبل از امتحان یا ارائه',
      en: 'Best way to test real understanding before an exam or presentation',
    },
    text: {
      fa: 'از این فصل از من آزمون شفاهی بگیر. هر بار فقط «یک سوال» بپرس (از ساده شروع کن و کم‌کم عمیق‌تر و تحلیلی‌تر شو). منتظر جواب من بمان؛ بعد از جوابم، بگو کدام قسمت درست بود، کدام نکته از متن جا افتاد و نمره از ۱۰ بده. سپس سوال بعدی را بپرس.',
      en: 'Quiz me orally on this chapter. Ask ONLY ONE question at a time, starting foundational and gradually becoming more analytical. Wait for my answer; then tell me what I got right, what key nuance from the text I missed, give a score out of 10, and ask the next question.',
    },
  },
  {
    id: 'questions-seminar',
    category: 'questions',
    audience: 'professor',
    title: {
      fa: 'سوالات چالشی برای بحث کلاسی و سمینار',
      en: 'Seminar & Class Discussion Prompts',
    },
    subtitle: {
      fa: 'ایجاد گفت‌وگوی زنده و مشارکت دانشجویان در کلاس',
      en: 'Sparks lively, high-level student participation in class',
    },
    text: {
      fa: '۷ سوال باز و چالش‌برانگیز برای شروع بحث کلاسی درباره این فصل طراحی کن که جواب بله/خیر نداشته باشند و دانشجویان را مجبور به استدلال بر اساس متن کنند. کنار هر سوال، «هدف آموزشی» و یک «سوال پیگیری (Follow-up)» برای هدایت بحث توسط استاد بنویس.',
      en: 'Create 7 open-ended, thought-provoking seminar discussion questions from this chapter that cannot be answered with yes/no and require textual reasoning. For each question, include the learning objective and one follow-up probe the instructor can use to deepen the debate.',
    },
  },
  {
    id: 'questions-misconceptions',
    category: 'questions',
    audience: 'both',
    title: {
      fa: 'تشخیص دام‌های مفهومی و اشتباهات رایج',
      en: 'Common Misconceptions & Conceptual Traps',
    },
    subtitle: {
      fa: 'پیشگیری از سوءبرداشت‌های متداول در تدریس و امتحان',
      en: 'Prevents frequent misunderstandings in lectures and exams',
    },
    text: {
      fa: '۵ سوءبرداشت یا اشتباه رایجی که دانشجویان معمولاً هنگام یادگیری این فصل مرتکب می‌شوند را شناسایی کن. برای هر مورد بنویس: ۱) تصور غلط چیست؟ ۲) چرا این اشتباه پیش می‌آید؟ ۳) توضیح دقیق و اصلاح‌شده مطابق متن کتاب چیست؟',
      en: 'Identify 5 common misconceptions or conceptual traps students often fall into when studying this chapter. For each, explain: 1) the misconception, 2) why it happens, and 3) the accurate correction grounded in the book.',
    },
  },

  // ==================== 4. SLIDE DECK PROMPTS (EXTENSIVE!) ====================
  {
    id: 'slides-university-lecture',
    category: 'slides',
    audience: 'professor',
    title: {
      fa: '۱. اسلاید تدریس دانشگاهی عمیق (ویژه استاد)',
      en: '1. Deep University Lecture Deck (Professor Edition)',
    },
    subtitle: {
      fa: 'قابل استفاده در بخش Customize ابزار Slide Deck — دقیق، علمی و بدون سطحی‌نگری',
      en: 'Paste into NotebookLM Slide Deck Customize — rigorous, structured, classroom-ready',
    },
    text: {
      fa: 'این فصل را به یک مجموعه اسلاید تدریس دانشگاهی دقیق و ساختاریافته تبدیل کن. به‌جای خلاصه‌گویی سطحی، ساختار منطقی نویسنده را حفظ کن: اسلاید ۱ اهداف یادگیری، اسلایدهای میانی شامل تعاریف دقیق، چارچوب‌های نظری، استدلال‌ها و مثال‌های کلیدی متن (هر اسلاید حداکثر ۴ بولت شفاف و خوانا)، و اسلاید پایانی شامل جمع‌بندی و ۲ سوال بحث کلاسی.',
      en: 'Turn this chapter into a rigorous, well-structured university lecture deck. Avoid shallow over-summarization; preserve the author’s logical progression: Slide 1 with learning objectives, core slides covering exact definitions, theoretical frameworks, key arguments, and concrete examples from the text (max 4 crisp bullets per slide), and a closing slide with key takeaways and 2 discussion questions.',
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
      fa: 'کاهش متن طولانی و تاکید بر نمایش بصری روابط و مقایسه‌ها',
      en: 'Minimizes walls of text and emphasizes comparisons, flows, and visual hierarchy',
    },
    text: {
      fa: 'برای این فصل اسلایدهایی با طراحی بصری تمیز و کم‌متن بساز. تا جای ممکن به‌جای پاراگراف‌های متنی، از جداول مقایسه‌ای، نمودارهای فرآیندی (مرحله‌به‌مرحله)، مقایسه «قبل و بعد» یا «مفهوم در برابر مثال» استفاده کن. هر اسلاید فقط یک ایده اصلی داشته باشد و تیتر هر اسلاید، پیام کلیدی همان اسلاید را بیان کند.',
      en: 'Design a clean, visual-first slide deck for this chapter with minimal text per slide. Wherever possible, replace dense bullets with comparison tables, step-by-step process flows, or concept-vs-example layouts. Dedicate each slide to one core idea, using action-oriented headlines that state the main takeaway.',
    },
  },
  {
    id: 'slides-deep-two-part',
    category: 'slides',
    audience: 'professor',
    title: {
      fa: '۳. اسلاید عمیق برای نیمه اول یا دوم یک فصل طولانی',
      en: '3. Deep-Dive Deck (Detailed Coverage Without Skipping)',
    },
    subtitle: {
      fa: 'برای وقتی می‌خواهید هیچ جزئیات مهمی از فصل حذف نشود',
      en: 'Best when you want thorough coverage without dropping important sub-topics',
    },
    text: {
      fa: 'تمام زیربخش‌های این فایل را با جزئیات کامل و بدون حذف مفاهیم فرعی مهم پوشش بده. برای هر زیربخش حداقل ۲ اسلاید اختصاص بده: اسلاید اول برای توضیح مفهوم و منطق آن، و اسلاید دوم برای مثال، داده یا کاربرد عملی ذکرشده در متن. لحن علمی، شفاف و آموزشی باشد.',
      en: 'Cover every sub-section of this source thoroughly without skipping important nuances. Dedicate at least 2 slides per major sub-section: the first explaining the core concept and logic, and the second presenting the concrete example, evidence, or practical application from the text. Keep the tone clear and academic.',
    },
  },
  {
    id: 'slides-student-seminar',
    category: 'slides',
    audience: 'student',
    title: {
      fa: '۴. اسلاید ارائه سمینار و کنفرانس دانشجویی',
      en: '4. Student Seminar & Research Presentation Deck',
    },
    subtitle: {
      fa: 'ساختار حرفه‌ای برای ارائه کلاسی، ژورنال کلاب و دفاع',
      en: 'Polished structure for class presentations, journal clubs, and defenses',
    },
    text: {
      fa: 'این فصل را به یک ارائه سمیناری حرفه‌ای برای دانشجو تبدیل کن با این ترتیب: ۱) طرح مسئله و اهمیت موضوع، ۲) چارچوب نظری و مفاهیم کلیدی، ۳) یافته‌ها یا استدلال‌های اصلی فصل، ۴) نقد، محدودیت‌ها و دیدگاه تحلیلی، ۵) نتیجه‌گیری و پیشنهاد برای پژوهش یا بحث آینده. متن اسلایدها کوتاه و آماده ارائه شفاهی باشد.',
      en: 'Transform this chapter into a polished student seminar presentation following this arc: 1) Problem statement & why it matters, 2) Theoretical framework & key terms, 3) Main arguments or findings, 4) Critical reflections & limitations, 5) Conclusion & future questions. Keep slide copy crisp and presentation-ready.',
    },
  },
  {
    id: 'slides-storytelling',
    category: 'slides',
    audience: 'both',
    title: {
      fa: '۵. اسلاید روایت‌محور و جذاب (برای مخاطب عمومی یا مطالعه آزاد)',
      en: '5. Story-Driven & Engaging Overview Deck',
    },
    subtitle: {
      fa: 'مناسب کارگاه‌ها، معرفی کتاب و مطالعه آزاد',
      en: 'Great for workshops, book talks, and engaging self-study',
    },
    text: {
      fa: 'محتوای این فصل را به شکل یک روایت جذاب و پیوسته در اسلایدها بچین؛ از یک سوال یا مثال کنجکاوی‌برانگیز از دل متن شروع کن، گره یا چالش اصلی را نشان بده، ایده‌های کلیدی فصل را مثل قطعات پازل یکی‌یکی رونمایی کن و با یک جمع‌بندی الهام‌بخش و کاربردی تمام کن.',
      en: 'Structure this chapter as a compelling narrative deck: open with an intriguing question or real example from the text, frame the central tension, reveal the chapter’s core insights step by step like puzzle pieces, and close with a memorable, actionable takeaway.',
    },
  },
  {
    id: 'slides-exam-cheatsheet',
    category: 'slides',
    audience: 'student',
    title: {
      fa: '۶. اسلاید جمع‌بندی و مرور سریع شب امتحان',
      en: '6. Exam Review & High-Yield Cheat-Sheet Slides',
    },
    subtitle: {
      fa: 'تمرکز روی کلیدواژه‌ها، تعاریف، فرمول‌ها و نکات امتحانی',
      en: 'Focuses on must-know definitions, distinctions, formulas, and exam cues',
    },
    text: {
      fa: 'یک مجموعه اسلاید جمع‌بندی سریع برای مرور قبل از امتحان از این فصل بساز: تمرکز روی تعاریف کلیدی، تفاوت بین مفاهیم مشابه، مراحل یا قوانین مهم، مثال‌های پرتکرار کتاب و در اسلاید آخر یک خلاصه «نکات طلایی که حتماً باید به خاطر بسپارید».',
      en: 'Build a high-yield exam review deck for this chapter focusing on essential definitions, distinctions between easily confused terms, key rules or processes, canonical examples from the text, and a final "Must-Remember Golden Points" slide.',
    },
  },

  // ==================== 5. AUDIO OVERVIEW PROMPTS ====================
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
      en: 'Deliver a thorough, structured academic walkthrough of this chapter. Instead of skimming, unpack technical terms in plain language, walk through the author’s main examples, and conclude with 3 key takeaways every listener should remember.',
    },
  },
  {
    id: 'audio-critical-debate',
    category: 'audio',
    audience: 'professor',
    title: {
      fa: 'پادکست مناظره علمی و بررسی زوایای مختلف',
      en: 'Critical Debate & Multiple Perspectives Podcast',
    },
    subtitle: {
      fa: 'بررسی نقادانه فصل از دو زاویه دید متفاوت برای تعمیق تفکر',
      en: 'Examines the chapter from two constructive angles to sharpen critical thinking',
    },
    text: {
      fa: 'درباره ایده‌های اصلی این فصل یک گفت‌وگوی تحلیلی و نقادانه بسازید: یکی از گویندگان از منطق و شواهد نویسنده دفاع کند و دیگری با سوالات چالشی، محدودیت‌ها، استثناها و کاربردهای عملی آن در دنیای امروز را به چالش بکشد.',
      en: 'Host a thoughtful academic debate on this chapter: one host champions the author’s logic and evidence while the other probes its assumptions, edge cases, limitations, and real-world relevance today.',
    },
  },
  {
    id: 'audio-preclass-briefing',
    category: 'audio',
    audience: 'student',
    title: {
      fa: 'پادکست آمادگی قبل از کلاس (مرور سریع در مسیر)',
      en: 'Pre-Class Warmup Briefing (Commute-Friendly)',
    },
    subtitle: {
      fa: 'آماده شدن برای کلاس یا سمینار در ۱۰ دقیقه',
      en: 'Get ready for class or seminar in 10 minutes',
    },
    text: {
      fa: 'این پادکست برای دانشجویی است که ۱۰ دقیقه دیگر سر کلاس این فصل می‌نشیند. یک نقشه راه روشن از موضوع اصلی فصل، ۵ کلیدواژه‌ای که استاد حتماً در کلاس به آن‌ها اشاره می‌کند و ۲ سوال هوشمندانه که دانشجو می‌تواند در کلاس بپرسد ارائه دهید.',
      en: 'This briefing is for a student heading into class in 10 minutes. Provide a crisp roadmap of the chapter’s main theme, 5 key terms the professor is sure to mention, and 2 smart questions the student can ask during class.',
    },
  },
];
