# Notebook Assistant 📚✨

**Smart study, research & document preparation companion for Google NotebookLM**

> ### 🌐 **Launch the Live Web App (100% Free, Zero Installation):**
> ## **[https://aminmoeinian.github.io/notebooklm-book-splitter/](https://aminmoeinian.github.io/notebooklm-book-splitter/)**
> *(Works on Mac, Windows & Mobile — no software install or mandatory sign-up required)*

---

## Overview (English)

Uploading a 500-page textbook, lecture packet, or long slide deck as a single file makes **Google NotebookLM** responses overly broad and lowers the quality of Audio Overviews, Slide Decks, and Study Guides.

**Notebook Assistant** is a **100% client-side, zero-server** web app designed for university professors, researchers, and students. It splits long documents locally inside your browser into focused 15–35 page chapters, builds a Markdown Knowledge Map and scientific citations, and prepares everything for NotebookLM.

### Key Features
* 📄 **Multi-Format Local Processing:** Supports **PDF**, **EPUB**, **Word (`.docx`)**, and **PowerPoint (`.pptx`)** — parsed and split 100% locally in your browser (`pdfjs-dist`, `pdf-lib`, `jszip`). Your files never leave your device.
* 🧠 **4 Flexible Splitting Modes:**
  1. **Built-in PDF Bookmarks:** Instant, accurate, and completely free.
  2. **Free Local Chapter Scan:** Detects Persian & English chapter headings directly inside the browser with zero API keys.
  3. **6-Provider AI Detection & Topic Grouping (15–35 pages):** Supports `Groq`, `Cerebras`, `Gemini`, `OpenRouter`, `Mistral`, and `Custom` OpenAI-compatible endpoints with **smart auto-failover** and vision support for scanned TOCs.
  4. **Fixed Page Chunks** + 1-click auto-split for long chapters (> 35 pages).
* 🗺️ **PDF + Markdown + Knowledge Map Exports:** Generates numbered chapters alongside an automatic `00 - Master Map & Relationships.md` (TF-IDF keyword overlap + Mermaid graph), `00 - Citation.bib` (BibTeX/APA), and `00 - NotebookLM Study Prompts.txt`.
* 🚀 **Direct Send to NotebookLM:** Includes a Manifest V3 **Chrome Extension** (`chrome-extension/`) for automated desktop uploads plus a **Google Drive** workflow for mobile & tablets.
* 💡 **28 Bilingual NotebookLM Prompts:** Curated across all 7 NotebookLM outputs (Chat, Slide Decks, Audio Overviews, Video Overviews, Mind Maps, Reports/Exam Banks, and Flashcards/Quizzes).
* ☁️ **Optional Free Cloud Sync:** Use immediately as a guest, or sign in (Email, Google, or Anonymous) to privately sync your AI provider keys and organized book library across devices.
* 🌍 **Bilingual & Modern UI:** Full **English (LTR)** and **Persian (RTL)** interface with Light & Dark Mode.

---

## معرفی (فارسی)

> ### 🌐 **ورود مستقیم به وب‌سایت آنلاین (رایگان و بدون نیاز به نصب):**
> ## **[https://aminmoeinian.github.io/notebooklm-book-splitter/](https://aminmoeinian.github.io/notebooklm-book-splitter/)**
> *(قابل استفاده روی مک، ویندوز و موبایل — بدون نیاز به نصب برنامه یا ثبت‌نام اجباری)*

وقتی یک کتاب حجیم، جزوه دانشگاهی یا اسلاید طولانی را به‌صورت یک‌جا در **Google NotebookLM** آپلود می‌کنید، پاسخ‌ها کلی می‌شوند و کیفیت ساخت اسلاید، پادکست و بانک سوال افت می‌کند.

**Notebook Assistant** یک ابزار **۱۰۰٪ رایگان و تحت مرورگر** برای اساتید دانشگاه، پژوهشگران و دانشجویان است که فایل‌های طولانی شما را به‌صورت **۱۰۰٪ محلی داخل مرورگر خودتان** به فصل‌ها و موضوعات دقیق (۱۵ تا ۳۵ صفحه‌ای) تبدیل می‌کند، نقشه ارتباطی Markdown و استناد علمی می‌سازد و برای NotebookLM آماده می‌کند.

### امکانات کلیدی
* 📄 **پشتیبانی از ۴ فرمت پرکاربرد:** `PDF`، کتاب‌های `EPUB`، اسناد `Word (.docx)` و ارائه‌های `PowerPoint (.pptx)`.
* 🔒 **حریم خصوصی ۱۰۰٪ (پردازش محلی):** هیچ فایل یا کتابی به سرور ما آپلود نمی‌شود؛ کل پردازش و برش فایل‌ها داخل مرورگر خود شما انجام می‌شود.
* 🧠 **۴ روش هوشمند تفکیک فصل‌ها:**
  1. **فهرست داخلی PDF (Bookmarks):** فوری، دقیق و کاملاً رایگان.
  2. **اسکن هوشمند محلی (رایگان):** تشخیص تیتر فصل‌های فارسی و انگلیسی داخل مرورگر بدون نیاز به کلید API.
  3. **هوش مصنوعی (تشخیص فصل + دسته‌بندی موضوعی ۱۵–۳۵ صفحه‌ای):** پشتیبانی از ۶ سرویس‌دهنده (`Groq`، `Cerebras`، `Gemini`، `OpenRouter`، `Mistral` و `Custom`) با **جایگزینی خودکار (Auto-Failover)** و پشتیبانی از کتاب‌های اسکن‌شده.
  4. **تقسیم بر اساس تعداد صفحه + برش خودکار فصل‌های طولانی** (بالای ۳۵ صفحه).
* 🗺️ **خروجی PDF، Markdown و نقشه دانش:** دریافت فایل ZIP شماره‌گذاری‌شده همراه با نقشه ارتباطی فصل‌ها (`00 - Master Map & Relationships.md`)، فایل استناد علمی (`BibTeX` / `APA`) و راهنمای پرامپت‌ها.
* 🚀 **ارسال مستقیم به NotebookLM:** همراه با **افزونه اختصاصی کروم** برای آپلود خودکار روی دسکتاپ + راهنمای **Google Drive** برای موبایل و تبلت.
* 💡 **۲۸ پرامپت تخصصی دوزبانه (فارسی و انگلیسی):** دسته‌بندی‌شده برای تمام ۷ خروجی NotebookLM (چت و تحقیق، اسلاید تدریس، پادکست صوتی، ویدیو، نقشه ذهنی، گزارش/بانک سوال، و فلش‌کارت/آزمون).
* ☁️ **کتابخانه و همگام‌سازی ابری (اختیاری و رایگان):** می‌توانید به‌صورت مهمان استفاده کنید یا با ورود (ایمیل، گوگل یا ناشناس)، کلیدهای API (کاملاً خصوصی) و کتابخانه فولدرهای خود را بین دستگاه‌ها همگام نگه دارید.
* 🌍 **دوزبانه و مدرن:** پشتیبانی کامل از **فارسی (RTL)** و **انگلیسی (LTR)** به همراه حالت روشن و تاریک (Light / Dark Mode).

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Automatic Deployment (GitHub Pages)
Every push to `main` automatically builds and deploys the live site via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).
