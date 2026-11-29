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
  RefreshCw,
  ShieldCheck,
  Sun,
  Wifi,
  X,
} from 'lucide-react';
import type { GeminiModel, Language, RemoteGeminiModel, ThemePreference } from '../types';
import { translations } from '../i18n';
import {
  DEFAULT_GEMINI_MODEL,
  fetchAvailableGeminiModels,
  testGeminiConnection,
} from '../lib/geminiService';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  apiKey: string;
  model: GeminiModel;
  theme: ThemePreference;
  onSave: (next: { apiKey: string; model: GeminiModel; theme: ThemePreference }) => void;
}

const STATIC_MODELS: Array<{ id: string; label: Record<Language, string> }> = [
  {
    id: DEFAULT_GEMINI_MODEL,
    label: {
      fa: 'Gemini 3.8 Flash — پیشنهادی (جدیدترین، سریع، دقیق و چندرسانه‌ای)',
      en: 'Gemini 3.8 Flash — Recommended (Latest, fast, accurate & multimodal)',
    },
  },
  {
    id: 'gemini-3.8-pro',
    label: {
      fa: 'Gemini 3.8 Pro — حرفه‌ای (بالاترین دقت برای کتاب‌های سنگین و اسکن‌شده)',
      en: 'Gemini 3.8 Pro — Pro Reasoning (Best for complex & scanned textbooks)',
    },
  },
  {
    id: 'gemini-3.8-flash-lite',
    label: {
      fa: 'Gemini 3.8 Flash-Lite — فوق‌سریع و سبک',
      en: 'Gemini 3.8 Flash-Lite — Ultra-fast & lightweight',
    },
  },
  {
    id: 'gemini-2.5-pro',
    label: {
      fa: 'Gemini 2.5 Pro — نسخه پشتیبان حرفه‌ای',
      en: 'Gemini 2.5 Pro — Classic Pro fallback',
    },
  },
];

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
  const [liveModels, setLiveModels] = useState<RemoteGeminiModel[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string; usedModel?: string } | null>(
    null
  );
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

  const handleRefreshModels = async () => {
    if (!draftKey.trim()) return;
    setLoadingModels(true);
    try {
      const models = await fetchAvailableGeminiModels(draftKey);
      if (models.length > 0) {
        setLiveModels(models);
        // If current draftModel isn't in the live list, pick the newest flash model automatically
        if (!models.some((m) => m.id === draftModel)) {
          const preferred =
            models.find((m) => m.id === DEFAULT_GEMINI_MODEL) ||
            models.find((m) => m.id.includes('flash') && !m.id.includes('lite')) ||
            models[0];
          if (preferred) setDraftModel(preferred.id);
        }
      }
    } finally {
      setLoadingModels(false);
    }
  };

  const handleTestKey = async () => {
    if (!draftKey.trim()) return;
    setTesting(true);
    setTestResult(null);

    let activeModel = draftModel;
    // Also fetch the real live models for this key so the dropdown stays forever up-to-date
    const models = await fetchAvailableGeminiModels(draftKey);
    if (models.length > 0) {
      setLiveModels(models);
      if (!models.some((m) => m.id === activeModel)) {
        const preferred =
          models.find((m) => m.id === DEFAULT_GEMINI_MODEL) ||
          models.find((m) => m.id.includes('flash') && !m.id.includes('lite')) ||
          models[0];
        if (preferred) {
          activeModel = preferred.id;
          setDraftModel(preferred.id);
        }
      }
    }

    const res = await testGeminiConnection(draftKey, activeModel);
    setTestResult({ ...res, usedModel: activeModel });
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

  const hasLiveModels = liveModels.length > 0;
  const staticHasCurrent = STATIC_MODELS.some((m) => m.id === draftModel);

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
                      ? `عالی! کلید API معتبر است و مدل ${testResult.usedModel} با موفقیت متصل شد.`
                      : `Success! Connected to ${testResult.usedModel}.`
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
                ? 'راهنمای قدم‌به‌گام دریافت کلید رایگان Gemini (در کمتر از ۱ دقیقه):'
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <label htmlFor="gemini-model" className="field-label">
              {t.geminiModelLabel}
              {hasLiveModels && (
                <span className="field-help" style={{ marginInlineStart: 6 }}>
                  ({liveModels.length} {lang === 'fa' ? 'مدل فعال از گوگل' : 'live models'})
                </span>
              )}
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={!draftKey.trim() || loadingModels}
              onClick={() => void handleRefreshModels()}
            >
              <RefreshCw size={13} className={loadingModels ? 'spin' : ''} aria-hidden="true" />
              <span>{lang === 'fa' ? 'دریافت مدل‌های فعال گوگل' : 'Refresh Live Models'}</span>
            </button>
          </div>
          <select
            id="gemini-model"
            dir="ltr"
            value={draftModel}
            onChange={(e) => {
              setDraftModel(e.target.value);
              setTestResult(null);
            }}
            className="text-input"
          >
            {hasLiveModels ? (
              liveModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName} ({m.id})
                </option>
              ))
            ) : (
              <>
                {!staticHasCurrent && <option value={draftModel}>{draftModel}</option>}
                {STATIC_MODELS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label[lang]}
                  </option>
                ))}
              </>
            )}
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
