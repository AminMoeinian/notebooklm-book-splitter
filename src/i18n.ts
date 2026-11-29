import type { Language } from './types';

export interface TranslationStrings {
  appTitle: string;
  appSubtitle: string;
  privacyBadge: string;
  settingsBtn: string;
  promptsBtn: string;
  langToggle: string;
  dropzoneTitle: string;
  dropzoneSubtitle: string;
  dropzoneButton: string;
  dropzoneHint: string;
  loadingPdf: string;
  changeFile: string;
  pagesUnit: string;
  bookmarksFound: string;
  noBookmarksFound: string;
  detectionBarTitle: string;
  modeBookmarks: string;
  modeAiChapters: string;
  modeAiTopics: string;
  modeFixedPages: string;
  pagesPerChunkLabel: string;
  applySplitBtn: string;
  aiNeedsKeyNotice: string;
  openSettingsLink: string;
  aiAnalyzing: string;
  aiAnalyzingScanned: string;
  chaptersHeading: string;
  chaptersSummary: (selected: number, total: number) => string;
  notebooklmLimitWarn: string;
  autoSplitLongBtn: (maxPages: number) => string;
  addChapterBtn: string;
  selectAllBtn: string;
  deselectAllBtn: string;
  colSelect: string;
  colIndex: string;
  colTitle: string;
  colStart: string;
  colEnd: string;
  colPages: string;
  colActions: string;
  longChapterTip: string;
  splitInHalfTitle: string;
  downloadSingleTitle: string;
  deleteChapterTitle: string;
  exportZipBtn: (count: number) => string;
  exportingProgress: (current: number, total: number, title: string) => string;
  exportSuccess: string;
  howToUseTitle: string;
  howToStep1: string;
  howToStep2: string;
  howToStep3: string;
  howToStep4: string;
  settingsTitle: string;
  geminiKeyLabel: string;
  geminiKeyPlaceholder: string;
  geminiKeyHelp: string;
  geminiKeyStep1: string;
  geminiKeyStep2: string;
  geminiKeyStep3: string;
  openAiStudioBtn: string;
  geminiModelLabel: string;
  themeLabel: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  saveSettingsBtn: string;
  closeBtn: string;
  promptsTitle: string;
  promptsIntro: string;
  copyBtn: string;
  copiedBtn: string;
  promptTutorTitle: string;
  promptTutorText: string;
  promptSlidesTitle: string;
  promptSlidesText: string;
  promptAudioTitle: string;
  promptAudioText: string;
  frontMatterTitle: string;
  partLabel: (n: number) => string;
  newChapterDefault: string;
  invalidPdfError: string;
  aiErrorPrefix: string;
  sourceBookmark: string;
  sourceAi: string;
  sourceChunk: string;
  sourceManual: string;
  footerNote: string;
  step1Label: string;
  step2Label: string;
  step3Label: string;
  trySampleBtn: string;
  modeBookmarksDesc: string;
  modeAiChaptersDesc: string;
  modeAiTopicsDesc: string;
  modeFixedPagesDesc: string;
  bookMapLabel: string;
  openNotebookLmBtn: string;
}

export const translations: Record<Language, TranslationStrings> = {
  fa: {
    appTitle: 'دستیار هوشمند مطالعه و پژوهش برای NotebookLM',
    appSubtitle:
      'کتاب‌های طولانی، مقالات، جزوه‌ها و اسلایدها (PDF، EPUB، Word، PowerPoint) را به بخش‌های منظم PDF یا Markdown به‌همراه نقشه ارتباط مفاهیم، استناد علمی و پرامپت‌های تخصصی تبدیل کنید.',
    privacyBadge: '۱۰۰٪ در مرورگر شما — فایل‌هایتان روی هیچ سروری آپلود نمی‌شود',
    settingsBtn: 'تنظیمات و کلید AI',
    promptsBtn: 'پرامپت‌های NotebookLM',
    langToggle: 'English',
    dropzoneTitle: 'فایل کتاب، مقاله یا اسلاید را اینجا بکشید و رها کنید',
    dropzoneSubtitle: 'مناسب برای کتاب‌های طولانی، جزوه‌های دانشگاهی، مقالات و ارائه‌ها (PDF • EPUB • Word • PowerPoint)',
    dropzoneButton: 'انتخاب فایل از سیستم',
    dropzoneHint: 'بدون نیاز به نصب نرم‌افزار • پشتیبانی از PDF, EPUB, DOCX, PPTX',
    loadingPdf: 'در حال بررسی ساختار و فهرست کتاب...',
    changeFile: 'تغییر فایل',
    pagesUnit: 'صفحه',
    bookmarksFound: 'فهرست مطالب داخلی (Bookmarks) شناسایی شد',
    noBookmarksFound: 'بوکمارک داخلی ندارد — می‌توانید از هوش مصنوعی یا تقسیم صفحه‌ای استفاده کنید',
    detectionBarTitle: 'روش دسته‌بندی فصل‌ها',
    modeBookmarks: 'فهرست داخلی PDF',
    modeAiChapters: 'تشخیص فصل با هوش مصنوعی',
    modeAiTopics: 'دسته‌بندی موضوعی با هوش مصنوعی',
    modeFixedPages: 'تقسیم بر اساس تعداد صفحه',
    pagesPerChunkLabel: 'صفحه در هر بخش:',
    applySplitBtn: 'اعمال',
    aiNeedsKeyNotice:
      'برای تشخیص هوشمند با هوش مصنوعی، حداقل یک کلید رایگان (Groq، Cerebras، Gemini یا OpenRouter) در تنظیمات وارد کنید.',
    openSettingsLink: 'افزودن کلید رایگان AI',
    aiAnalyzing: 'در حال تحلیل فهرست و ساختار کتاب با هوش مصنوعی...',
    aiAnalyzingScanned: 'کتاب اسکن‌شده به نظر می‌رسد؛ در حال خواندن تصویری فهرست با Gemini Vision...',
    chaptersHeading: 'فهرست فصل‌ها و بخش‌های آماده خروجی',
    chaptersSummary: (selected, total) => `${selected} بخش از ${total} بخش برای خروجی انتخاب شده`,
    notebooklmLimitWarn:
      'توجه: نسخه رایگان NotebookLM حداکثر ۵۰ منبع در هر نوت‌بوک قبول می‌کند. بهتر است تعداد فایل‌ها کمتر از ۵۰ باشد.',
    autoSplitLongBtn: (max) => `خرد کردن فصل‌های بالای ${max} صفحه`,
    addChapterBtn: 'افزودن بخش جدید',
    selectAllBtn: 'انتخاب همه',
    deselectAllBtn: 'لغو انتخاب',
    colSelect: 'انتخاب',
    colIndex: '#',
    colTitle: 'عنوان فصل / فایل خروجی',
    colStart: 'از صفحه',
    colEnd: 'تا صفحه',
    colPages: 'تعداد',
    colActions: 'عملیات',
    longChapterTip: 'بالای ۴۰ صفحه — برای یادگیری عمیق‌تر در NotebookLM بهتر است این فصل را دو نیم کنید.',
    splitInHalfTitle: 'تقسیم این فصل به دو نیمه',
    downloadSingleTitle: 'دانلود تکی این فصل',
    deleteChapterTitle: 'حذف از لیست',
    exportZipBtn: (count) => `ساخت و دانلود فایل ZIP (${count} فصل آماده NotebookLM)`,
    exportingProgress: (current, total, title) => `در حال ساخت فایل ${current} از ${total}: ${title}`,
    exportSuccess: 'فایل ZIP با موفقیت ساخته و دانلود شد! حالا پوشه را از حالت فشرده خارج کرده و فایل‌ها را در NotebookLM بکشید.',
    howToUseTitle: 'راهنمای سریع استفاده در Google NotebookLM',
    howToStep1: 'فایل ZIP دانلود شده را باز (Unzip) کنید تا فایل‌های شماره‌گذاری‌شده فصل‌ها را ببینید.',
    howToStep2: 'وارد NotebookLM شوید، یک Notebook جدید بسازید و همه فایل‌های فصل‌ها را یک‌جا بکشید و رها کنید (Drag & Drop).',
    howToStep3: 'در پنل سمت چپ (Sources)، فقط تیک «فصل ۱» را روشن بگذارید و تیک بقیه فصل‌ها را بردارید.',
    howToStep4: 'حالا اسلاید، پادکست (Audio Overview) یا چت فقط روی همان فصل تمرکز می‌کند و عمیق توضیح می‌دهد!',
    settingsTitle: 'تنظیمات برنامه و هوش مصنوعی',
    geminiKeyLabel: 'کلید رایگان Google Gemini API',
    geminiKeyPlaceholder: 'AIzaSy...',
    geminiKeyHelp:
      'کلیدهای شما کاملاً خصوصی هستند: در مرورگر ذخیره می‌شوند و در صورت ورود به حساب کاربری، به‌صورت خصوصی روی همه دستگاه‌هایتان همگام‌سازی می‌شوند.',
    geminiKeyStep1: '۱. وارد سایت Google AI Studio شوید و با جیمیل خود لاگین کنید.',
    geminiKeyStep2: '۲. روی دکمه Create API key کلیک کنید.',
    geminiKeyStep3: '۳. کلید ساخته‌شده را کپی کرده و در کادر بالا قرار دهید.',
    openAiStudioBtn: 'دریافت کلید رایگان از Google AI Studio',
    geminiModelLabel: 'مدل هوش مصنوعی Gemini',
    themeLabel: 'پوسته ظاهری (Theme)',
    themeSystem: 'هماهنگ با سیستم',
    themeLight: 'روشن',
    themeDark: 'تیره',
    saveSettingsBtn: 'ذخیره تنظیمات',
    closeBtn: 'بستن',
    promptsTitle: 'پرامپت‌های استاندارد مطالعه تدریجی در NotebookLM',
    promptsIntro:
      'پس از آپلود فصل‌ها و زدن تیک یک فصل در NotebookLM، این دستورها را کپی کنید تا به‌جای خلاصه ۱۵ اسلایدی، عمیق و قدم‌به‌قدم پیش بروید:',
    copyBtn: 'کپی',
    copiedBtn: 'کپی شد!',
    promptTutorTitle: '۱. معلم خصوصی مرحله‌به‌مرحله (برای چت / Configure Chat)',
    promptTutorText:
      'نقش یک استاد دانشگاه و معلم خصوصی صبور را بازی کن. فقط بر اساس منبع انتخاب‌شده پیش برو. ابتدا این فصل را به زیربخش‌های منطقی و کوتاه تقسیم کن و فهرست آن‌ها را نشان بده. سپس فقط زیربخش اول را با جزئیات کامل، مثال‌های ملموس و زبان شفاف تدریس کن و در پایان یک سوال مفهومی از من بپرس. تا زمانی که خودم نگفته‌ام «بریم بخش بعدی»، هرگز سراغ زیربخش بعدی نرو.',
    promptSlidesTitle: '۲. دستور سفارشی برای ساخت اسلاید عمیق (Slide Deck Customize)',
    promptSlidesText:
      'روی این فصل به صورت عمیق و آموزشی تمرکز کن. به‌جای خلاصه‌گویی کلی، مفاهیم کلیدی، تعاریف دقیق، ارتباط بین ایده‌ها و مثال‌های مهم متن را در اسلایدهای منظم و قابل تدریس در کلاس دانشگاهی ارائه بده.',
    promptAudioTitle: '۳. دستور سفارشی برای پادکست آموزشی (Audio Overview Customize)',
    promptAudioText:
      'این فصل را به شکل یک بحث آموزشی عمیق و ساختاریافته توضیح دهید. اصطلاحات تخصصی متن را به زبان ساده باز کنید، مثال‌های کتاب را مرور کنید و در پایان ۳ نکته کلیدی که دانشجو باید به خاطر بسپارد را جمع‌بندی کنید.',
    frontMatterTitle: 'مقدمه و صفحات آغازین',
    partLabel: (n) => `بخش ${n}`,
    newChapterDefault: 'فصل جدید',
    invalidPdfError: 'امکان خواندن این فایل PDF وجود ندارد. لطفاً مطمئن شوید فایل سالم و بدون رمز عبور است.',
    aiErrorPrefix: 'خطا در پردازش هوش مصنوعی: ',
    sourceBookmark: 'فهرست PDF',
    sourceAi: 'هوش مصنوعی',
    sourceChunk: 'تقسیم صفحه‌ای',
    sourceManual: 'دستی',
    footerNote: 'متن‌باز و رایگان برای اساتید، دانشجویان و پژوهشگران • پردازش ۱۰۰٪ محلی در مرورگر',
    step1Label: '۱. انتخاب فایل (PDF، EPUB، Word، اسلاید)',
    step2Label: '۲. تنظیم و بررسی بخش‌ها',
    step3Label: '۳. خروجی برای NotebookLM',
    trySampleBtn: 'امتحان با کتاب نمونه',
    modeBookmarksDesc: 'استخراج فوری و رایگان از فهرست داخلی فایل PDF',
    modeAiChaptersDesc: 'تشخیص هوشمند فصل‌ها و کتاب‌های اسکن‌شده با سرویس انتخابی شما',
    modeAiTopicsDesc: 'تقسیم به موضوعات ۱۵ تا ۳۵ صفحه‌ای برای یادگیری عمیق',
    modeFixedPagesDesc: 'برش منظم کتاب بر اساس تعداد صفحه دلخواه',
    bookMapLabel: 'نقشه بصری حجم فصل‌ها (نارنجی = بالای ۴۰ صفحه)',
    openNotebookLmBtn: 'باز کردن Google NotebookLM',
  },
  en: {
    appTitle: 'Notebook Assistant — Smart Research & Study Companion',
    appSubtitle:
      'Transform long books, papers, Word documents, EPUBs, and PowerPoint decks into clean chapters, Markdown knowledge maps, academic citations, and tailored NotebookLM prompts.',
    privacyBadge: '100% Client-Side — Your documents never leave your device',
    settingsBtn: 'AI & Settings',
    promptsBtn: 'NotebookLM Prompts',
    langToggle: 'فارسی',
    dropzoneTitle: 'Drag & drop your book, paper, or slides here',
    dropzoneSubtitle: 'Built for long textbooks, academic papers, lecture notes & decks (PDF • EPUB • Word • PowerPoint)',
    dropzoneButton: 'Choose Document File',
    dropzoneHint: 'Zero installation • Supports PDF, EPUB, DOCX, PPTX',
    loadingPdf: 'Inspecting PDF structure and bookmarks...',
    changeFile: 'Change File',
    pagesUnit: 'pages',
    bookmarksFound: 'PDF Bookmarks / Table of Contents detected',
    noBookmarksFound: 'No embedded bookmarks found — use Gemini AI or page-based splitting',
    detectionBarTitle: 'Chapter Detection Method',
    modeBookmarks: 'PDF Bookmarks',
    modeAiChapters: 'AI Chapter Detection',
    modeAiTopics: 'AI Topic Modules (Deep Study)',
    modeFixedPages: 'Fixed Page Chunks',
    pagesPerChunkLabel: 'Pages per part:',
    applySplitBtn: 'Apply',
    aiNeedsKeyNotice:
      'Add at least one free API key (Groq, Cerebras, Gemini, or OpenRouter) in Settings to use AI detection.',
    openSettingsLink: 'Add Free AI Key',
    aiAnalyzing: 'Analyzing book structure and TOC with AI...',
    aiAnalyzingScanned: 'Scanned PDF detected; reading Table of Contents images with Gemini Vision...',
    chaptersHeading: 'Detected Chapters & Sections',
    chaptersSummary: (selected, total) => `${selected} of ${total} sections selected for export`,
    notebooklmLimitWarn:
      'Note: Free NotebookLM notebooks allow up to 50 sources. Consider keeping your export under 50 files.',
    autoSplitLongBtn: (max) => `Split chapters > ${max} pages`,
    addChapterBtn: 'Add Section',
    selectAllBtn: 'Select All',
    deselectAllBtn: 'Deselect All',
    colSelect: 'Use',
    colIndex: '#',
    colTitle: 'Chapter Title / File Name',
    colStart: 'Start Page',
    colEnd: 'End Page',
    colPages: 'Pages',
    colActions: 'Actions',
    longChapterTip: 'Over 40 pages — splitting this chapter in half helps NotebookLM study it more deeply.',
    splitInHalfTitle: 'Split this chapter into two halves',
    downloadSingleTitle: 'Download this chapter PDF',
    deleteChapterTitle: 'Remove from list',
    exportZipBtn: (count) => `Export ZIP (${count} PDFs ready for NotebookLM)`,
    exportingProgress: (current, total, title) => `Creating file ${current} of ${total}: ${title}`,
    exportSuccess: 'ZIP downloaded! Unzip the folder and drag all chapter PDFs straight into NotebookLM.',
    howToUseTitle: 'Quick Guide: Gradual Studying in Google NotebookLM',
    howToStep1: 'Unzip the downloaded folder to see your neatly numbered chapter PDFs.',
    howToStep2: 'Open Google NotebookLM, create a new notebook, and drag & drop all chapter files at once.',
    howToStep3: 'In the left Sources panel, keep ONLY "Chapter 1" checked and uncheck the rest.',
    howToStep4: 'Now Chat, Slide Decks, Study Guides, and Audio Overviews will focus deeply on just that chapter!',
    settingsTitle: 'Settings & AI Providers',
    geminiKeyLabel: 'Free Google Gemini API Key',
    geminiKeyPlaceholder: 'AIzaSy...',
    geminiKeyHelp:
      'Your keys stay private: saved in your browser, and privately synced across your devices when signed in.',
    geminiKeyStep1: '1. Visit Google AI Studio and sign in with your Google account.',
    geminiKeyStep2: '2. Click "Create API key".',
    geminiKeyStep3: '3. Copy the key and paste it above.',
    openAiStudioBtn: 'Get Free Key from Google AI Studio',
    geminiModelLabel: 'Gemini Model',
    themeLabel: 'Appearance (Theme)',
    themeSystem: 'System Default',
    themeLight: 'Light',
    themeDark: 'Dark',
    saveSettingsBtn: 'Save Settings',
    closeBtn: 'Close',
    promptsTitle: 'Gradual Study Prompts for NotebookLM',
    promptsIntro:
      'After uploading your chapters and checking a single chapter in NotebookLM, paste these prompts for deep, paced learning:',
    copyBtn: 'Copy',
    copiedBtn: 'Copied!',
    promptTutorTitle: '1. Step-by-Step Private Tutor (Chat / Configure Chat)',
    promptTutorText:
      'Act as a patient university professor and tutor. Work strictly from the selected source. First, break this chapter into short, logical sub-sections and show me the outline. Then teach ONLY Sub-section 1 in depth with concrete examples, and end with one conceptual check-in question. Never move to the next sub-section until I explicitly say "next".',
    promptSlidesTitle: '2. Deep Lecture Slides (Slide Deck Customize)',
    promptSlidesText:
      'Focus deeply on this single chapter. Instead of a high-level summary, preserve key definitions, arguments, theoretical frameworks, and concrete examples from the text as clear, university-grade lecture slides.',
    promptAudioTitle: '3. Deep Study Podcast (Audio Overview Customize)',
    promptAudioText:
      'Deliver a thorough, structured academic walkthrough of this chapter. Explain technical terms clearly, walk through the author’s main examples, and conclude with 3 key takeaways every student should remember.',
    frontMatterTitle: 'Front Matter & Preface',
    partLabel: (n) => `Part ${n}`,
    newChapterDefault: 'New Section',
    invalidPdfError: 'Could not read this PDF file. Please make sure it is a valid, unencrypted PDF.',
    aiErrorPrefix: 'AI processing error: ',
    sourceBookmark: 'Bookmark',
    sourceAi: 'Gemini AI',
    sourceChunk: 'Page Chunk',
    sourceManual: 'Manual',
    footerNote: 'Free & open-source for professors, students, and researchers • 100% local browser processing',
    step1Label: '1. Choose File (PDF, EPUB, Word, Slides)',
    step2Label: '2. Review & Split Sections',
    step3Label: '3. Export for NotebookLM',
    trySampleBtn: 'Try sample book',
    modeBookmarksDesc: 'Instant free extraction from embedded PDF bookmarks',
    modeAiChaptersDesc: 'Smart chapter detection (supports scanned TOCs with Gemini)',
    modeAiTopicsDesc: 'Breaks book into 15–35 page study modules for deep learning',
    modeFixedPagesDesc: 'Evenly split book into custom page chunks',
    bookMapLabel: 'Visual Chapter Size Map (amber = over 40 pages)',
    openNotebookLmBtn: 'Open Google NotebookLM',
  },
};
