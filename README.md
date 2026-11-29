# Notebook Assistant 📚✨

**دستیار هوشمند مطالعه، پژوهش و آماده‌سازی کتاب‌ها و اسناد طولانی برای Google NotebookLM**

> ### 🌐 **ورود مستقیم به وب‌سایت آنلاین (رایگان و بدون نیاز به نصب):**
> ## **[https://aminmoeinian.github.io/notebooklm-book-splitter/](https://aminmoeinian.github.io/notebooklm-book-splitter/)**
> *(قابل استفاده روی مک، ویندوز و موبایل — بدون نیاز به نصب برنامه یا ثبت‌نام اجباری)*

---

## معرفی (فارسی)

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

## Overview (English)

> ### 🌐 **Launch the Live Web App (100% Free, Zero Installation):**
> ## **[https://aminmoeinian.github.io/notebooklm-book-splitter/](https://aminmoeinian.github.io/notebooklm-book-splitter/)**

**Notebook Assistant** is a **100% client-side, zero-server** web companion for **Google NotebookLM**, designed for university professors, researchers, and students across Mac, Windows, and Mobile.

### Key Features
* **Multi-Format Local Processing:** Supports **PDF**, **EPUB**, **Word (`.docx`)**, and **PowerPoint (`.pptx`)** — parsed and split 100% locally in your browser (`pdfjs-dist`, `pdf-lib`, `jszip`). Your files never leave your device.
* **4 Flexible Splitting Modes:**
  * Instant built-in **PDF Bookmarks**
  * **Free Local Chapter Scan** (no API key needed)
  * **6-Provider AI Detection & Topic Grouping** (`Groq`, `Cerebras`, `Gemini`, `OpenRouter`, `Mistral`, `Custom`) with smart auto-failover and scanned-TOC vision support
  * **Fixed Page Chunks** + 1-click split for chapters over 35 pages
* **PDF + Markdown + Knowledge Map Exports:** Generates numbered chapters alongside an automatic `00 - Master Map & Relationships.md` (TF-IDF keyword overlap + Mermaid graph), `00 - Citation.bib` (BibTeX/APA), and `00 - NotebookLM Study Prompts.txt`.
* **Direct Send to NotebookLM:** Includes a Manifest V3 **Chrome Extension** (`chrome-extension/`) for automated desktop uploads plus a **Google Drive** workflow for mobile.
* **28 Bilingual NotebookLM Prompts:** Curated for Chat, Slide Decks, Audio Overviews, Video Overviews, Mind Maps, Reports/Exam Banks, and Flashcards/Quizzes.
* **Optional Free Cloud Sync:** Use immediately as a guest, or sign in (Email, Google, or Anonymous) to privately sync your AI provider keys and organized book library across devices.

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
