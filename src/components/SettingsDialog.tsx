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
import type { AiProvider, GeminiModel, Language, RemoteGeminiModel, ThemePreference } from '../types';
import { translations } from '../i18n';
import {
  DEFAULT_MODELS,
  fetchAvailableGeminiModels,
  testAiConnection,
} from '../lib/geminiService';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  provider: AiProvider;
  apiKey: string;
  model: GeminiModel;
  theme: ThemePreference;
  onSave: (next: {
    provider: AiProvider;
    apiKey: string;
    model: GeminiModel;
    theme: ThemePreference;
  }) => void;
}

const PROVIDER_MODELS: Record<AiProvider, Array<{ id: string; label: Record<Language, string> }>> = {
  gemini: [
    {
      id: 'gemini-3.8-flash',
      label: {
        fa: 'Gemini 3.8 Flash — پیشنهادی (سریع، دقیق و پشتیبانی از کتاب اسکن‌شده)',
        en: 'Gemini 3.8 Flash — Recommended (Fast, accurate & scanned PDF Vision)',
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
      id: 'gemini-3.8-pro',
      label: {
        fa: 'Gemini 3.8 Pro — حرفه‌ای (بالاترین دقت)',
        en: 'Gemini 3.8 Pro — Highest reasoning accuracy',
      },
    },
  ],
  groq: [
    {
      id: 'llama-3.3-70b-versatile',
      label: {
        fa: 'Llama 3.3 70B (متن‌باز رایگان — فوق‌سریع و بسیار دقیق)',
        en: 'Llama 3.3 70B (Free Open-Source — Ultra-fast & very accurate)',
      },
    },
    {
      id: 'qwen/qwen3-32b',
      label: {
        fa: 'Qwen 3 32B (متن‌باز رایگان — عالی برای فارسی و انگلیسی)',
        en: 'Qwen 3 32B (Free Open-Source — Great for Persian & English)',
      },
    },
    {
      id: 'llama-3.1-8b-instant',
      label: {
        fa: 'Llama 3.1 8B Instant (متن‌باز رایگان — بسیار سبک)',
        en: 'Llama 3.1 8B Instant (Free Open-Source — Instant speed)',
      },
    },
  ],
  openrouter: [
    {
      id: 'meta-llama/llama-3.3-70b-instruct:free',
      label: {
        fa: 'Llama 3.3 70B Free (متن‌باز رایگان OpenRouter)',
        en: 'Llama 3.3 70B Free (OpenRouter Open-Source)',
      },
    },
    {
      id: 'qwen/qwen3-235b-a22b:free',
      label: {
        fa: 'Qwen 3 235B Free (متن‌باز رایگان — عالی برای فارسی)',
        en: 'Qwen 3 235B Free (Open-Source — Strong Persian & English)',
      },
    },
    {
      id: 'deepseek/deepseek-r1:free',
      label: {
        fa: 'DeepSeek R1 Free (متن‌باز رایگان OpenRouter)',
        en: 'DeepSeek R1 Free (OpenRouter Open-Source)',
      },
    },
  ],
};

const PROVIDER_INFO: Record<
  AiProvider,
  {
    name: Record<Language, string>;
    url: string;
    keyPlaceholder: string;
    btnLabel: Record<Language, string>;
    note: Record<Language, string>;
  }
> = {
  gemini: {
    name: { fa: 'Google Gemini', en: 'Google Gemini' },
    url: 'https://aistudio.google.com/apikey',
    keyPlaceholder: 'AIzaSy... or AQ....',
    btnLabel: {
      fa: 'دریافت کلید رایگان از Google AI Studio',
      en: 'Get Free Key from Google AI Studio',
    },
    note: {
      fa: 'بهترین گزینه برای کتاب‌های اسکن‌شده (دارای Gemini Vision). بدون نیاز به کارت بانکی.',
      en: 'Best for scanned PDFs (multimodal Vision). Free tier requires no credit card.',
    },
  },
  groq: {
    name: { fa: 'Groq (متن‌باز رایگان)', en: 'Groq (Free Open-Source)' },
    url: 'https://console.groq.com/keys',
    keyPlaceholder: 'gsk_...',
    btnLabel: {
      fa: 'دریافت کلید رایگان از Groq Console',
      en: 'Get Free Key from Groq Console',
    },
    note: {
      fa: 'مدل‌های متن‌باز رایگان (Llama 3.3 / Qwen) با سرعت فوق‌العاده بالا (۲ ثانیه برای کل کتاب!).',
      en: 'Free open-source models (Llama 3.3 / Qwen) at blazing speed (~2 seconds per book!).',
    },
  },
  openrouter: {
    name: { fa: 'OpenRouter (متن‌باز رایگان)', en: 'OpenRouter (Free Open-Source)' },
    url: 'https://openrouter.ai/keys',
    keyPlaceholder: 'sk-or-v1-...',
    btnLabel: {
      fa: 'دریافت کلید رایگان از OpenRouter',
      en: 'Get Free Key from OpenRouter',
    },
    note: {
      fa: 'دسترسی رایگان به مدل‌های متن‌باز قدرتمند (:free) مثل Llama 3.3، Qwen و DeepSeek.',
      en: 'Free access to top open-source (:free) models like Llama 3.3, Qwen, and DeepSeek.',
    },
  },
};

export function SettingsDialog({
  open,
  onClose,
  lang,
  provider,
  apiKey,
  model,
  theme,
  onSave,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draftProvider, setDraftProvider] = useState<AiProvider>(provider);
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
      setDraftProvider(provider);
      setDraftKey(apiKey);
      setDraftModel(model);
      setDraftTheme(theme);
      setTestResult(null);
      setShowKey(false);
    }
  }, [open, provider, apiKey, model, theme]);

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

  const handleProviderChange = (nextProvider: AiProvider) => {
    setDraftProvider(nextProvider);
    setDraftModel(DEFAULT_MODELS[nextProvider]);
    setLiveModels([]);
    setTestResult(null);
  };

  const handleRefreshModels = async () => {
    if (draftProvider !== 'gemini' || !draftKey.trim()) return;
    setLoadingModels(true);
    try {
      const models = await fetchAvailableGeminiModels(draftKey);
      if (models.length > 0) {
        setLiveModels(models);
        if (!models.some((m) => m.id === draftModel)) {
          const preferred =
            models.find((m) => m.id === DEFAULT_MODELS.gemini) ||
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
    if (draftProvider === 'gemini') {
      const models = await fetchAvailableGeminiModels(draftKey);
      if (models.length > 0) {
        setLiveModels(models);
        if (!models.some((m) => m.id === activeModel)) {
          const preferred =
            models.find((m) => m.id === DEFAULT_MODELS.gemini) ||
            models.find((m) => m.id.includes('flash') && !m.id.includes('lite')) ||
            models[0];
          if (preferred) {
            activeModel = preferred.id;
            setDraftModel(preferred.id);
          }
        }
      }
    }

    const res = await testAiConnection({
      provider: draftProvider,
      apiKey: draftKey,
      model: activeModel,
    });
    setTestResult({ ...res, usedModel: activeModel });
    setTesting(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      provider: draftProvider,
      apiKey: draftKey.trim(),
      model: draftModel,
      theme: draftTheme,
    });
    dialogRef.current?.close();
  };

  const pInfo = PROVIDER_INFO[draftProvider];
  const staticList = PROVIDER_MODELS[draftProvider];
  const hasLiveModels = draftProvider === 'gemini' && liveModels.length > 0;
  const staticHasCurrent = staticList.some((m) => m.id === draftModel);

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
        {/* Provider Selector */}
        <fieldset className="field-group">
          <legend className="field-label">
            {lang === 'fa'
              ? 'سرویس هوش مصنوعی (Gemini یا مدل‌های متن‌باز رایگان)'
              : 'AI Provider (Gemini or Free Open-Source Models)'}
          </legend>
          <div className="theme-options">
            {(['gemini', 'groq', 'openrouter'] as const).map((p) => (
              <label key={p} className={`theme-pill ${draftProvider === p ? 'is-active' : ''}`}>
                <input
                  type="radio"
                  name="ai-provider"
                  value={p}
                  checked={draftProvider === p}
                  onChange={() => handleProviderChange(p)}
                />
                <span>{PROVIDER_INFO[p].name[lang]}</span>
              </label>
            ))}
          </div>
          <p className="field-help">{pInfo.note[lang]}</p>
        </fieldset>

        <div className="field-group">
          <label htmlFor="gemini-api-key" className="field-label">
            {lang === 'fa' ? `کلید API برای ${pInfo.name.fa}` : `${pInfo.name.en} API Key`}
          </label>
          <div className="input-with-actions">
            <input
              id="gemini-api-key"
              type={showKey ? 'text' : 'password'}
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              placeholder={pInfo.keyPlaceholder}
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
                      ? `عالی! اتصال با مدل ${testResult.usedModel} با موفقیت برقرار شد.`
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

          <div className="info-box">
            <strong className="info-box-title">
              {lang === 'fa'
                ? 'راهنمای سریع دریافت کلید رایگان (کمتر از ۱ دقیقه):'
                : 'Quick Guide to Get a Free API Key (Under 1 Minute):'}
            </strong>
            <ol className="steps-list-numbered">
              <li>
                {lang === 'fa'
                  ? 'روی دکمه زیر کلیک کنید و با حساب گوگل (Gmail) خود وارد شوید.'
                  : 'Click the button below and sign in with your Google/GitHub account.'}
              </li>
              <li>
                {lang === 'fa'
                  ? 'روی دکمه Create API Key کلیک کرده و کلید ساخته‌شده را کپی کنید.'
                  : 'Click "Create API Key" and copy the generated key.'}
              </li>
              <li>
                {lang === 'fa'
                  ? 'کلید را در کادر بالا بچسبانید و «تست اتصال» را بزنید. (نیاز به کارت بانکی ندارد!)'
                  : 'Paste the key above and click "Test Key". (No credit card required!)'}
              </li>
            </ol>
            <a
              href={pInfo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-teal btn-sm"
            >
              <span>{pInfo.btnLabel[lang]}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>

            <div className="provider-compare">
              <strong>
                {lang === 'fa'
                  ? 'مقایسه سریع ۳ سرویس رایگان برای دریافت API Key:'
                  : 'Quick Comparison of 3 Free API Key Providers:'}
              </strong>
              <ul>
                <li>
                  <strong>Google AI Studio (Gemini):</strong>{' '}
                  {lang === 'fa'
                    ? 'تنها گزینه با قابلیت خواندن تصویری کتاب‌های اسکن‌شده (Vision).'
                    : 'Best all-rounder + Vision for scanned PDFs.'}{' '}
                  <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">
                    aistudio.google.com/apikey
                  </a>
                </li>
                <li>
                  <strong>Groq Console (Llama 3.3 / Qwen):</strong>{' '}
                  {lang === 'fa'
                    ? 'مدل‌های متن‌باز رایگان با سرعت فوق‌العاده (~۲ ثانیه) بدون نیاز به کارت بانکی.'
                    : 'Blazing-fast (~2s) free open-source models, no credit card.'}{' '}
                  <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer">
                    console.groq.com/keys
                  </a>
                </li>
                <li>
                  <strong>OpenRouter (:free):</strong>{' '}
                  {lang === 'fa'
                    ? 'دسترسی به ده‌ها مدل متن‌باز رایگان (Qwen 3، Llama 3.3، DeepSeek R1).'
                    : 'Access dozens of :free open-source models (Qwen 3, Llama, DeepSeek).'}{' '}
                  <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">
                    openrouter.ai/keys
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="field-group">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <label htmlFor="gemini-model" className="field-label">
              {lang === 'fa' ? 'انتخاب مدل هوش مصنوعی' : 'AI Model'}
              {hasLiveModels && (
                <span className="field-help" style={{ marginInlineStart: 6 }}>
                  ({liveModels.length} {lang === 'fa' ? 'مدل فعال' : 'live models'})
                </span>
              )}
            </label>
            {draftProvider === 'gemini' && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={!draftKey.trim() || loadingModels}
                onClick={() => void handleRefreshModels()}
              >
                <RefreshCw size={13} className={loadingModels ? 'spin' : ''} aria-hidden="true" />
                <span>{lang === 'fa' ? 'دریافت مدل‌های فعال گوگل' : 'Refresh Live Models'}</span>
              </button>
            )}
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
                {staticList.map((opt) => (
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
