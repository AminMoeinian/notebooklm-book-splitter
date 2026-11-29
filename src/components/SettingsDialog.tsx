import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Wifi,
  X,
} from 'lucide-react';
import type { GeminiModel, Language, ThemePreference } from '../types';
import { translations } from '../i18n';
import { testGeminiConnection } from '../lib/geminiService';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  apiKey: string;
  model: GeminiModel;
  theme: ThemePreference;
  onSave: (next: { apiKey: string; model: GeminiModel; theme: ThemePreference }) => void;
}

export function SettingsDialog({
  open,
  onClose,
  lang,
  apiKey,
  model,
  theme,
  onSave,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draftKey, setDraftKey] = useState(apiKey);
  const [draftModel, setDraftModel] = useState<GeminiModel>(model);
  const [draftTheme, setDraftTheme] = useState<ThemePreference>(theme);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null);
  const t = translations[lang];

  useEffect(() => {
    if (open) {
      setDraftKey(apiKey);
      setDraftModel(model);
      setDraftTheme(theme);
      setTestResult(null);
      setShowKey(false);
    }
  }, [open, apiKey, model, theme]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback for browsers without native closedby="any" (e.g. Safari)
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

  const handleTestKey = async () => {
    if (!draftKey.trim()) return;
    setTesting(true);
    setTestResult(null);
    const res = await testGeminiConnection(draftKey, draftModel);
    setTestResult(res);
    setTesting(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      apiKey: draftKey.trim(),
      model: draftModel,
      theme: draftTheme,
    });
    dialogRef.current?.close();
  };

  const modelOptions: Array<{ value: GeminiModel; label: Record<Language, string> }> = [
    {
      value: 'gemini-2.5-flash',
      label: {
        fa: 'Gemini 2.5 Flash — پیشنهادی (سریع، دقیق، سهمیه رایگان عالی)',
        en: 'Gemini 2.5 Flash — Recommended (Fast, accurate, generous free tier)',
      },
    },
    {
      value: 'gemini-2.5-pro',
      label: {
        fa: 'Gemini 2.5 Pro — حرفه‌ای (بالاترین دقت برای کتاب‌های سنگین و اسکن‌شده فارسی)',
        en: 'Gemini 2.5 Pro — Pro Reasoning (Best for complex textbooks & scanned TOCs)',
      },
    },
    {
      value: 'gemini-2.5-flash-lite',
      label: {
        fa: 'Gemini 2.5 Flash-Lite — فوق‌سریع و سبک (مناسب کتاب‌های خیلی حجیم)',
        en: 'Gemini 2.5 Flash-Lite — Ultra-fast & lightweight (High quota efficiency)',
      },
    },
    {
      value: 'gemini-2.0-flash',
      label: {
        fa: 'Gemini 2.0 Flash — نسخه پایدار کلاسیک (پشتیبان)',
        en: 'Gemini 2.0 Flash — Classic stable fallback',
      },
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-wide"
      aria-labelledby="settings-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="settings-dialog-title" className="dialog-title">
          <KeyRound size={20} aria-hidden="true" />
          <span>{t.settingsTitle}</span>
        </h1>
        <button
          type="button"
          className="icon-btn"
          aria-label={t.closeBtn}
          onClick={() => dialogRef.current?.close()}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="dialog-body">
        <div className="field-group">
          <label htmlFor="gemini-api-key" className="field-label">
            {t.geminiKeyLabel}
          </label>
          <div className="input-with-actions">
            <input
              id="gemini-api-key"
              type={showKey ? 'text' : 'password'}
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              placeholder={t.geminiKeyPlaceholder}
              value={draftKey}
              onChange={(e) => {
                setDraftKey(e.target.value);
                setTestResult(null);
              }}
              className="text-input"
              autoFocus
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label={showKey ? 'Hide key' : 'Show key'}
              onClick={() => setShowKey((s) => !s)}
            >
              {showKey ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!draftKey.trim() || testing}
              onClick={() => void handleTestKey()}
            >
              {testing ? (
                <Loader2 size={14} className="spin" aria-hidden="true" />
              ) : (
                <Wifi size={14} aria-hidden="true" />
              )}
              <span>{lang === 'fa' ? 'تست اتصال' : 'Test Key'}</span>
            </button>
          </div>

          {testResult && (
            <div className={`banner ${testResult.ok ? 'banner-success' : 'banner-error'}`}>
              <div className="banner-content">
                {testResult.ok ? (
                  <CheckCircle2 size={16} aria-hidden="true" />
                ) : (
                  <AlertCircle size={16} aria-hidden="true" />
                )}
                <span>
                  {testResult.ok
                    ? lang === 'fa'
                      ? 'عالی! کلید API معتبر است و اتصال به Gemini برقرار شد.'
                      : 'Success! Your Gemini API key is valid and connected.'
                    : `${lang === 'fa' ? 'خطا در اتصال: ' : 'Connection failed: '}${testResult.error}`}
                </span>
              </div>
            </div>
          )}

          <p className="field-help">
            <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} aria-hidden="true" />
            {t.geminiKeyHelp}
          </p>

          {/* Detailed Step-by-Step Guide to get a Free Gemini API Key */}
          <div className="info-box">
            <strong className="info-box-title">
              {lang === 'fa'
                ? 'راهنمای قدم‌به‌قدم دریافت کلید رایگان Gemini (در کمتر از ۱ دقیقه):'
                : 'Step-by-Step Guide to Get a Free Gemini API Key (Under 1 Minute):'}
            </strong>
            <ol className="steps-list-numbered">
              <li>
                {lang === 'fa'
                  ? 'روی دکمه زیر کلیک کنید تا صفحه Google AI Studio باز شود و با حساب جیمیل (Gmail) خود وارد شوید.'
                  : 'Click the button below to open Google AI Studio and sign in with your Google/Gmail account.'}
              </li>
              <li>
                {lang === 'fa'
                  ? 'روی دکمه آبی «Create API key» کلیک کنید (اگر پروژه‌ای نداشتید گزینه «Create API key in new project» را بزنید).'
                  : 'Click "Create API key" (if prompted, choose "Create API key in new project").'}
              </li>
              <li>
                {lang === 'fa'
                  ? 'کد ساخته‌شده (که با AIza شروع می‌شود) را کپی کرده، در کادر بالا بچسبانید و دکمه «تست اتصال» را بزنید.'
                  : 'Copy the generated key (starts with AIza...), paste it in the field above, and click "Test Key".'}
              </li>
              <li>
                {lang === 'fa'
                  ? 'نیاز به کارت بانکی ندارد! سهمیه رایگان گوگل برای تقسیم ده‌ها کتاب در ماه کاملاً کافی است. (نکته: در صورت مشاهده محدودیت منطقه‌ای در ایران، با VPN یا DNS مناسب باز کنید.)'
                  : 'No credit card required! Google’s free tier easily covers dozens of books per month.'}
              </li>
            </ol>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-teal btn-sm"
            >
              <span>{t.openAiStudioBtn}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="gemini-model" className="field-label">
            {t.geminiModelLabel}
          </label>
          <select
            id="gemini-model"
            value={draftModel}
            onChange={(e) => {
              setDraftModel(e.target.value as GeminiModel);
              setTestResult(null);
            }}
            className="text-input"
          >
            {modelOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label[lang]}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="field-group theme-fieldset">
          <legend className="field-label">{t.themeLabel}</legend>
          <div className="theme-options">
            {(
              [
                { value: 'system', label: t.themeSystem, icon: Monitor },
                { value: 'light', label: t.themeLight, icon: Sun },
                { value: 'dark', label: t.themeDark, icon: Moon },
              ] as const
            ).map(({ value, label, icon: Icon }) => (
              <label key={value} className={`theme-pill ${draftTheme === value ? 'is-active' : ''}`}>
                <input
                  type="radio"
                  name="theme-pref"
                  value={value}
                  checked={draftTheme === value}
                  onChange={() => setDraftTheme(value)}
                />
                <Icon size={15} aria-hidden="true" />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="dialog-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => dialogRef.current?.close()}
          >
            {t.closeBtn}
          </button>
          <button type="submit" className="btn btn-primary">
            {t.saveSettingsBtn}
          </button>
        </div>
      </form>
    </dialog>
  );
}
