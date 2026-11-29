import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Chrome,
  Download,
  ExternalLink,
  HardDrive,
  Send,
  X,
} from 'lucide-react';
import type { Language } from '../types';

interface DirectSendDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  extensionConnected: boolean;
  hasReadyBook: boolean;
  onTriggerDirectSend: () => void;
}

export function DirectSendDialog({
  open,
  onClose,
  lang,
  extensionConnected,
  hasReadyBook,
  onTriggerDirectSend,
}: DirectSendDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<'extension' | 'drive'>('extension');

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

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-wide"
      aria-labelledby="direct-send-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="direct-send-title" className="dialog-title">
          <Send size={20} aria-hidden="true" />
          <span>
            {lang === 'fa'
              ? 'ارسال مستقیم به Google NotebookLM'
              : 'Direct Send to Google NotebookLM'}
          </span>
        </h1>
        <button
          type="button"
          className="icon-btn"
          aria-label={lang === 'fa' ? 'بستن' : 'Close'}
          onClick={() => dialogRef.current?.close()}
          autoFocus
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="dialog-body">
        <div className="prompt-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'extension'}
            className={`prompt-tab ${tab === 'extension' ? 'is-active' : ''}`}
            onClick={() => setTab('extension')}
          >
            <Chrome size={15} aria-hidden="true" />
            <span>
              {lang === 'fa' ? 'افزونه کروم (ارسال ۱ کلیکی دسکتاپ)' : 'Chrome Extension (1-Click Desktop)'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'drive'}
            className={`prompt-tab ${tab === 'drive' ? 'is-active' : ''}`}
            onClick={() => setTab('drive')}
          >
            <HardDrive size={15} aria-hidden="true" />
            <span>
              {lang === 'fa' ? 'روش Google Drive (موبایل و همه پلتفرم‌ها)' : 'Google Drive Flow (Mobile & All)'}
            </span>
          </button>
        </div>

        {tab === 'extension' ? (
          <>
            <div className={`banner ${extensionConnected ? 'banner-success' : 'banner-info'}`}>
              <div className="banner-content">
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>
                  {extensionConnected
                    ? lang === 'fa'
                      ? 'افزونه کروم Notebook Assistant متصل و آماده ارسال مستقیم است!'
                      : 'Notebook Assistant Chrome Extension is connected and ready!'
                    : lang === 'fa'
                      ? 'افزونه هنوز روی مرورگر شما نصب نشده است. با نصب یک‌باره آن (۳۰ ثانیه)، فایل‌ها بدون دانلود و آپلود دستی مستقیم به NotebookLM منتقل می‌شوند.'
                      : 'Extension not detected yet. Install it once (30 seconds) to send split chapters directly into NotebookLM without manual unzip/upload.'}
                </span>
              </div>
            </div>

            {extensionConnected && hasReadyBook ? (
              <button
                type="button"
                className="btn btn-teal btn-lg"
                onClick={() => {
                  dialogRef.current?.close();
                  onTriggerDirectSend();
                }}
              >
                <Send size={17} aria-hidden="true" />
                <span>
                  {lang === 'fa'
                    ? 'ارسال مستقیم فصل‌های انتخاب‌شده به NotebookLM'
                    : 'Send Selected Chapters Directly to NotebookLM'}
                </span>
              </button>
            ) : (
              <div className="info-box">
                <strong className="info-box-title">
                  {lang === 'fa'
                    ? 'نصب آسان افزونه روی Chrome / Edge / Brave (در ۳۰ ثانیه):'
                    : 'Quick 30-Second Install on Chrome / Edge / Brave:'}
                </strong>
                <ol className="steps-list-numbered">
                  <li>
                    {lang === 'fa'
                      ? 'روی دکمه زیر کلیک کنید تا فایل ZIP افزونه دانلود شود و آن را از حالت فشرده خارج (Unzip) کنید.'
                      : 'Click below to download the extension ZIP and unzip it into a folder.'}
                  </li>
                  <li>
                    {lang === 'fa'
                      ? 'در نوار آدرس مرورگر بنویسید chrome://extensions و کلید Developer Mode (بالا سمت راست) را روشن کنید.'
                      : 'Open chrome://extensions in your browser and enable "Developer mode" (top right).'}
                  </li>
                  <li>
                    {lang === 'fa'
                      ? 'روی «Load unpacked» کلیک کرده و پوشه افزونه را انتخاب کنید. سپس این صفحه را Refresh بزنید!'
                      : 'Click "Load unpacked", select the unzipped folder, and refresh this page!'}
                  </li>
                </ol>

                <a
                  href="./notebook-assistant-extension.zip"
                  download="notebook-assistant-extension.zip"
                  className="btn btn-teal"
                >
                  <Download size={16} aria-hidden="true" />
                  <span>
                    {lang === 'fa'
                      ? 'دانلود افزونه کروم (notebook-assistant-extension.zip)'
                      : 'Download Chrome Extension (.zip)'}
                  </span>
                </a>
              </div>
            )}
          </>
        ) : (
          <div className="info-box">
            <strong className="info-box-title">
              {lang === 'fa'
                ? 'روش پایدار و رسمی Google Drive (مناسب موبایل، آیپد، سافاری و همه دستگاه‌ها):'
                : 'Official Google Drive Workflow (Works on Mobile, iPad, Safari & All Devices):'}
            </strong>
            <ol className="steps-list-numbered">
              <li>
                {lang === 'fa'
                  ? 'بسته فصل‌ها را با دکمه «ساخت و دانلود ZIP» ذخیره و در یک پوشه در Google Drive خود قرار دهید.'
                  : 'Export your split chapters and upload the folder to your Google Drive.'}
              </li>
              <li>
                {lang === 'fa'
                  ? 'وارد Google NotebookLM شوید و یک Notebook جدید بسازید.'
                  : 'Open Google NotebookLM and create a new notebook.'}
              </li>
              <li>
                {lang === 'fa'
                  ? 'گزینه Add Source → Google Drive را بزنید و فصل‌ها به‌همراه فایل Master Map را مستقیم از درایو انتخاب کنید!'
                  : 'Choose Add Source → Google Drive and select your chapters + Master Map directly from Drive!'}
              </li>
            </ol>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <a
                href="https://drive.google.com/drive/my-drive"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <span>{lang === 'fa' ? 'باز کردن Google Drive' : 'Open Google Drive'}</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a
                href="https://notebooklm.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
              >
                <span>{lang === 'fa' ? 'باز کردن NotebookLM' : 'Open NotebookLM'}</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        <div className="dialog-footer">
          <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.close()}>
            {lang === 'fa' ? 'بستن' : 'Close'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
