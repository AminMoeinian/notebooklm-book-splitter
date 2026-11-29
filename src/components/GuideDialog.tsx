import { useEffect, useRef } from 'react';
import {
  BookOpen,
  FileText,
  HelpCircle,
  Layers,
  Scissors,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import type { Language } from '../types';

interface GuideDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export function GuideDialog({ open, onClose, lang }: GuideDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  const isFa = lang === 'fa';

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-lg"
      aria-labelledby="guide-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="guide-dialog-title" className="dialog-title">
          <HelpCircle size={20} aria-hidden="true" />
          <span>{isFa ? 'راهنمای استفاده و معرفی Notebook Assistant' : 'About & How to Use Notebook Assistant'}</span>
        </h1>
        <button
          type="button"
          className="icon-btn"
          aria-label={isFa ? 'بستن' : 'Close'}
          onClick={() => dialogRef.current?.close()}
          autoFocus
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="dialog-body">
        {/* Intro Hero Card */}
        <div className="guide-hero-box">
          <div className="guide-hero-icon" aria-hidden="true">
            <BookOpen size={22} />
          </div>
          <div>
            <h2>
              {isFa
                ? 'چرا این ابزار برای NotebookLM و پژوهشگران ساخته شده؟'
                : 'Why use Notebook Assistant with NotebookLM?'}
            </h2>
            <p>
              {isFa
                ? 'وقتی یک کتاب ۵۰۰ صفحه‌ای، جزوه دانشگاهی یا اسلاید طولانی را یک‌جا در NotebookLM آپلود می‌کنید، پاسخ‌ها کلی می‌شوند و ساخت پادکست، اسلاید و بانک سوال کیفیت کمتری دارد. این ابزار فایل شما را ۱۰۰٪ داخل مرورگر به فصل‌ها و موضوعات دقیق ۱۵ تا ۳۵ صفحه‌ای تبدیل می‌کند، نقشه ارتباطی Markdown و استناد علمی می‌سازد و آماده ارسال به NotebookLM می‌کند.'
                : 'Uploading a huge book or slide deck as a single file makes NotebookLM responses broad and unfocused. Notebook Assistant splits your documents 100% locally in your browser into focused 15–35 page chapters, builds a Markdown Knowledge Map + BibTeX/APA citations, and sends them straight to NotebookLM.'}
            </p>
          </div>
        </div>

        {/* 4 Steps */}
        <div>
          <h3 className="guide-section-title">
            {isFa ? 'چطور در ۴ قدم ساده از آن استفاده کنیم؟' : 'How it works in 4 simple steps'}
          </h3>
          <div className="guide-steps-grid">
            <div className="guide-step-card">
              <div className="guide-step-num">
                <UploadCloud size={15} aria-hidden="true" />
                <span>{isFa ? 'قدم ۱' : 'Step 1'}</span>
              </div>
              <strong>{isFa ? 'انتخاب فایل آموزشی یا پژوهشی' : 'Drop your document'}</strong>
              <p>
                {isFa
                  ? 'فایل PDF، کتاب EPUB، سند Word (.docx) یا پاورپوینت (.pptx) خود را انتخاب کنید.'
                  : 'Choose any PDF, EPUB e-book, Word (.docx), or PowerPoint (.pptx) file.'}
              </p>
            </div>

            <div className="guide-step-card">
              <div className="guide-step-num">
                <Layers size={15} aria-hidden="true" />
                <span>{isFa ? 'قدم ۲' : 'Step 2'}</span>
              </div>
              <strong>{isFa ? 'انتخاب روش تفکیک فصل‌ها' : 'Choose or refine chapters'}</strong>
              <p>
                {isFa
                  ? 'اگر فایل فهرست داخلی داشته باشد خودکار تفکیک می‌شود؛ در غیر این صورت از اسکن رایگان یا هوش مصنوعی استفاده کنید.'
                  : 'Built-in bookmarks are detected automatically, or use Free Local Scan / AI / Fixed Page Chunks.'}
              </p>
            </div>

            <div className="guide-step-card">
              <div className="guide-step-num">
                <Send size={15} aria-hidden="true" />
                <span>{isFa ? 'قدم ۳' : 'Step 3'}</span>
              </div>
              <strong>{isFa ? 'خروجی ZIP، Markdown یا ارسال مستقیم' : 'Export or Direct Send'}</strong>
              <p>
                {isFa
                  ? 'خروجی PDF یا Markdown (همراه با نقشه ارتباطی فصل‌ها) را دانلود کنید یا با افزونه کروم مستقیم به NotebookLM بفرستید.'
                  : 'Download a ready-to-upload ZIP (PDF, Markdown + Knowledge Map) or send directly via the Chrome Extension.'}
              </p>
            </div>

            <div className="guide-step-card">
              <div className="guide-step-num">
                <Sparkles size={15} aria-hidden="true" />
                <span>{isFa ? 'قدم ۴' : 'Step 4'}</span>
              </div>
              <strong>{isFa ? 'استفاده از پرامپت‌های تخصصی' : 'Run NotebookLM Prompts'}</strong>
              <p>
                {isFa
                  ? 'از بخش «پرامپت‌ها» برای تولید اسلاید تدریس، پادکست، نقشه ذهنی، آزمون و مرور ادبیات استفاده کنید.'
                  : 'Open the built-in Prompt Library tailored for Slides, Audio/Video Overviews, Mind Maps, and Quizzes.'}
              </p>
            </div>
          </div>
        </div>

        {/* Comparison of Splitting Methods */}
        <div>
          <h3 className="guide-section-title">
            {isFa ? 'کدام روش دسته‌بندی فصل برای فایل من بهتر است؟' : 'Which splitting method should I pick?'}
          </h3>
          <div className="guide-methods-list">
            <div className="guide-method-row">
              <span className="guide-method-icon">
                <Layers size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>{isFa ? 'فهرست داخلی PDF (پیش‌فرض و فوری)' : 'Built-in PDF Bookmarks (Instant & Free)'}</strong>
                <p>
                  {isFa
                    ? 'سریع‌ترین و دقیق‌ترین روش بدون مصرف اینترنت؛ اگر PDF شما فهرست داخلی (Bookmark) داشته باشد به‌صورت خودکار فعال می‌شود.'
                    : 'Fastest and most accurate when your PDF already contains a table of contents outline.'}
                </p>
              </div>
            </div>

            <div className="guide-method-row">
              <span className="guide-method-icon">
                <FileText size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>{isFa ? 'اسکن هوشمند محلی (رایگان، بدون کلید API)' : 'Free Local Chapter Scan (No API Key)'}</strong>
                <p>
                  {isFa
                    ? 'متن صفحات را داخل مرورگر می‌گردد و تیترهایی مثل «فصل ۱»، «بخش ۲» یا «Chapter 1» را بدون نیاز به هوش مصنوعی پیدا می‌کند.'
                    : 'Scans page text directly in your browser to find Chapter / Section headings with zero API keys.'}
                </p>
              </div>
            </div>

            <div className="guide-method-row">
              <span className="guide-method-icon is-ai">
                <Sparkles size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>
                  {isFa ? 'هوش مصنوعی (تشخیص فصل / دسته‌بندی موضوعی)' : 'AI Detection (Chapters & Topic Grouping)'}
                </strong>
                <p>
                  {isFa
                    ? 'بهترین گزینه برای کتاب‌های اسکن‌شده، مقالات بدون فهرست یا وقتی می‌خواهید کتاب را به بسته‌های ۱۵ تا ۳۵ صفحه‌ای موضوعی تقسیم کنید.'
                    : 'Ideal for scanned books, unindexed PDFs, or grouping content into 15–35 page study topics.'}
                </p>
              </div>
            </div>

            <div className="guide-method-row">
              <span className="guide-method-icon">
                <Scissors size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>{isFa ? 'تقسیم بر اساس تعداد صفحه' : 'Fixed Page Chunks'}</strong>
                <p>
                  {isFa
                    ? 'برش منظم و سریع فایل (مثلاً هر ۲۵ صفحه یک فایل) برای جزوه‌ها و فایل‌های بدون ساختار.'
                    : 'Splits any document into equal page-count chunks (e.g. every 25 pages) instantly.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Privacy & Free Account Note */}
        <div className="banner banner-success">
          <div className="banner-content">
            <ShieldCheck size={17} aria-hidden="true" />
            <span>
              {isFa
                ? '۱۰۰٪ رایگان و امن: فایل‌های PDF شما هیچ‌وقت به سرور ما آپلود نمی‌شوند و تمام برش‌ها روی دستگاه خودتان انجام می‌شود. ساخت حساب کاربری کاملاً اختیاری است و فقط برای همگام‌سازی خصوصی کلیدهای API و کتابخانه شما بین دستگاه‌ها استفاده می‌شود.'
                : '100% Free & Private: Your PDF files never leave your device. Creating an account is completely optional and only syncs your private AI keys and saved library across devices.'}
            </span>
          </div>
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.close()}>
            {isFa ? 'متوجه شدم' : 'Got it'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
