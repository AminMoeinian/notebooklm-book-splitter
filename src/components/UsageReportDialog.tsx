import { useEffect, useRef } from 'react';
import { Activity, Clock, Cpu, Layers, RotateCcw, Sparkles, X } from 'lucide-react';
import type { AiUsageReport, CumulativeUsageStats, Language } from '../types';

interface UsageReportDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  lastReport: AiUsageReport | null;
  cumulative: CumulativeUsageStats;
  onResetStats: () => void;
}

export function UsageReportDialog({
  open,
  onClose,
  lang,
  lastReport,
  cumulative,
  onResetStats,
}: UsageReportDialogProps) {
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

  const fmt = (n: number) => n.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US');

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="usage-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="usage-dialog-title" className="dialog-title">
          <Activity size={20} aria-hidden="true" />
          <span>{lang === 'fa' ? 'گزارش پردازش و مصرف AI' : 'AI Processing & Token Usage'}</span>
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
        {lastReport && (
          <>
            <div className="usage-hero">
              <div className="usage-model-pill">
                <Sparkles size={14} aria-hidden="true" />
                <span dir="ltr">
                  {lastReport.provider.toUpperCase()} • {lastReport.model}
                </span>
              </div>
              <div className="usage-stats-grid">
                <div className="stat-box">
                  <span className="stat-label">
                    <Clock size={13} aria-hidden="true" />
                    {lang === 'fa' ? 'زمان پردازش' : 'Duration'}
                  </span>
                  <strong className="stat-value">
                    {(lastReport.durationMs / 1000).toFixed(1)}s
                  </strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">
                    <Layers size={13} aria-hidden="true" />
                    {lang === 'fa' ? 'فصل شناسایی‌شده' : 'Chapters'}
                  </span>
                  <strong className="stat-value">{fmt(lastReport.chaptersFound)}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">
                    <Cpu size={13} aria-hidden="true" />
                    {lang === 'fa' ? 'توکن ورودی' : 'Input Tokens'}
                  </span>
                  <strong className="stat-value">{fmt(lastReport.inputTokens)}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">
                    <Cpu size={13} aria-hidden="true" />
                    {lang === 'fa' ? 'توکن خروجی' : 'Output Tokens'}
                  </span>
                  <strong className="stat-value">{fmt(lastReport.outputTokens)}</strong>
                </div>
              </div>
              <p className="field-help" style={{ marginBlockStart: '0.5rem' }}>
                {lang === 'fa'
                  ? `مجموع این تحلیل: ${fmt(lastReport.totalTokens)} توکن (در پلن رایگان کاملاً ناچیز و رایگان)`
                  : `Total for this run: ${fmt(lastReport.totalTokens)} tokens (well within free tier)`}
              </p>

              {lastReport.fallbackTrail.length > 0 && (
                <div className="banner banner-info" style={{ marginBlockStart: '0.4rem' }}>
                  <div className="banner-content">
                    <span>
                      {lang === 'fa'
                        ? `جایگزینی هوشمند انجام شد: پس از خطا در (${lastReport.fallbackTrail.join(' / ')})، خودکار با ${lastReport.provider.toUpperCase()} تکمیل شد.`
                        : `Auto-failover triggered: skipped (${lastReport.fallbackTrail.join(' / ')}) and succeeded with ${lastReport.provider.toUpperCase()}.`}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        <div className="info-box">
          <strong className="info-box-title">
            {lang === 'fa' ? 'مجموع مصرف شما در این مرورگر:' : 'Cumulative Usage in This Browser:'}
          </strong>
          <div className="cumulative-row">
            <span>
              {lang === 'fa' ? 'تعداد تحلیل‌ها:' : 'Total Runs:'}{' '}
              <strong>{fmt(cumulative.totalRequests)}</strong>
            </span>
            <span>
              {lang === 'fa' ? 'کل توکن ورودی:' : 'Input:'}{' '}
              <strong>{fmt(cumulative.totalInputTokens)}</strong>
            </span>
            <span>
              {lang === 'fa' ? 'کل توکن خروجی:' : 'Output:'}{' '}
              <strong>{fmt(cumulative.totalOutputTokens)}</strong>
            </span>
          </div>
        </div>

        <div className="dialog-footer dialog-footer-spread">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={cumulative.totalRequests === 0}
            onClick={onResetStats}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{lang === 'fa' ? 'صفر کردن آمار' : 'Reset Stats'}</span>
          </button>

          <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.close()}>
            {lang === 'fa' ? 'عالی، بستن' : 'Done'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
