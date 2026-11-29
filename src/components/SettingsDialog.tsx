import { useEffect, useRef, useState } from 'react';
import {
  Activity,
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
import type {
  AiProvider,
  Language,
  ProviderConfigMap,
  ProviderHealth,
  RemoteGeminiModel,
  ThemePreference,
} from '../types';
import { translations } from '../i18n';
import {
  ALL_PROVIDERS,
  checkProviderHealth,
  DEFAULT_PROVIDER_CONFIGS,
  fetchAvailableProviderModels,
} from '../lib/geminiService';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  isSignedIn: boolean;
  primaryProvider: AiProvider;
  configs: ProviderConfigMap;
  healthMap: Partial<Record<AiProvider, ProviderHealth>>;
  onUpdateHealth: (next: Partial<Record<AiProvider, ProviderHealth>>) => void;
  theme: ThemePreference;
  onSave: (next: {
    primaryProvider: AiProvider;
    configs: ProviderConfigMap;
    theme: ThemePreference;
  }) => void;
}

const PROVIDER_MODELS: Record<AiProvider, Array<{ id: string; label: Record<Language, string> }>> = {
  groq: [
    {
      id: 'openai/gpt-oss-20b',
      label: {
        fa: 'GPT-OSS 20B — پیشنهادی (فوق‌سریع و رایگان)',
        en: 'GPT-OSS 20B — Recommended (Ultra-fast & free)',
      },
    },
    {
      id: 'qwen/qwen3.8-27b',
      label: {
        fa: 'Qwen 3.8 27B — عالی برای فارسی و انگلیسی',
        en: 'Qwen 3.8 27B — Strong Persian & English',
      },
    },
    {
      id: 'openai/gpt-oss-120b',
      label: {
        fa: 'GPT-OSS 120B — حرفه‌ای و بسیار دقیق',
        en: 'GPT-OSS 120B — Flagship accuracy',
      },
    },
  ],
  cerebras: [
    {
      id: 'llama-3.3-70b',
      label: {
        fa: 'Llama 3.3 70B (۱ میلیون توکن رایگان روزانه)',
        en: 'Llama 3.3 70B (1M free tokens/day)',
      },
    },
    {
      id: 'qwen-3-32b',
      label: {
        fa: 'Qwen 3 32B (فوق‌سریع • عالی برای فارسی)',
        en: 'Qwen 3 32B (Blazing fast • Great for Persian)',
      },
    },
  ],
  gemini: [
    {
      id: 'gemini-3.5-flash-lite',
      label: {
        fa: 'Gemini 3.5 Flash-Lite — پیشنهادی (فوق‌سریع + بدون شلوغی سرور)',
        en: 'Gemini 3.5 Flash-Lite — Recommended (Ultra-fast & reliable)',
      },
    },
    {
      id: 'gemini-3.8-flash',
      label: {
        fa: 'Gemini 3.8 Flash — دقیق + Vision کتاب اسکن‌شده',
        en: 'Gemini 3.8 Flash — High accuracy + Scanned PDF Vision',
      },
    },
  ],
  openrouter: [
    {
      id: 'meta-llama/llama-3.3-70b-instruct:free',
      label: {
        fa: 'Llama 3.3 70B Free (متن‌باز رایگان)',
        en: 'Llama 3.3 70B Free (Open-Source)',
      },
    },
    {
      id: 'qwen/qwen3-235b-a22b:free',
      label: {
        fa: 'Qwen 3 235B Free (عالی برای فارسی)',
        en: 'Qwen 3 235B Free (Great for Persian)',
      },
    },
    {
      id: 'deepseek/deepseek-r1:free',
      label: {
        fa: 'DeepSeek R1 Free (رایگان)',
        en: 'DeepSeek R1 Free',
      },
    },
  ],
  mistral: [
    {
      id: 'mistral-small-latest',
      label: {
        fa: 'Mistral Small (پلن رایگان Experiment)',
        en: 'Mistral Small (Free Experiment Tier)',
      },
    },
    {
      id: 'open-mistral-nemo',
      label: {
        fa: 'Mistral Nemo (متن‌باز سریع)',
        en: 'Mistral Nemo (Fast Open-Source)',
      },
    },
  ],
  custom: [],
};

const PROVIDER_META: Record<
  AiProvider,
  {
    shortName: string;
    tag: Record<Language, string>;
    url: string;
    keyPlaceholder: string;
    btnLabel: Record<Language, string>;
    note: Record<Language, string>;
  }
> = {
  groq: {
    shortName: 'Groq',
    tag: { fa: 'فوق‌سریع • رایگان', en: 'Ultra-Fast • Free' },
    url: 'https://console.groq.com/keys',
    keyPlaceholder: 'gsk_...',
    btnLabel: { fa: 'دریافت کلید رایگان Groq', en: 'Get Free Groq Key' },
    note: {
      fa: 'سریع‌ترین پردازش (~۱ تا ۲ ثانیه برای کل کتاب) با مدل‌های متن‌باز رایگان Llama 3.3 و Qwen 3.',
      en: 'Blazing-fast (~1–2s per book) with free open-source Llama 3.3 & Qwen 3 models.',
    },
  },
  cerebras: {
    shortName: 'Cerebras',
    tag: { fa: '۱M توکن رایگان/روز', en: '1M Free Tokens/Day' },
    url: 'https://cloud.cerebras.ai',
    keyPlaceholder: 'csk-...',
    btnLabel: { fa: 'دریافت کلید رایگان Cerebras', en: 'Get Free Cerebras Key' },
    note: {
      fa: 'سهمیه رایگان روزانه ۱ میلیون توکن! یکی از بهترین گزینه‌ها برای سرویس پشتیبان و پردازش سریع.',
      en: '1 million free tokens every day! Ideal primary or failover engine.',
    },
  },
  gemini: {
    shortName: 'Google Gemini',
    tag: { fa: 'کتاب اسکن‌شده (Vision)', en: 'Scanned PDF Vision' },
    url: 'https://aistudio.google.com/apikey',
    keyPlaceholder: 'AIzaSy... / AQ....',
    btnLabel: { fa: 'دریافت کلید Google AI Studio', en: 'Get Google AI Studio Key' },
    note: {
      fa: 'پشتیبانی از خواندن تصویری کتاب‌های اسکن‌شده (Gemini Vision). بدون نیاز به کارت بانکی.',
      en: 'Supports multimodal Vision for scanned PDFs. Free tier requires no credit card.',
    },
  },
  openrouter: {
    shortName: 'OpenRouter',
    tag: { fa: 'مدل‌های :free رایگان', en: 'Free :free Models' },
    url: 'https://openrouter.ai/keys',
    keyPlaceholder: 'sk-or-v1-...',
    btnLabel: { fa: 'دریافت کلید رایگان OpenRouter', en: 'Get Free OpenRouter Key' },
    note: {
      fa: 'دسترسی رایگان به مدل‌های متن‌باز :free مثل Qwen 3 235B، Llama 3.3 و DeepSeek R1.',
      en: 'Free gateway to :free open-source models like Qwen 3 235B, Llama 3.3 & DeepSeek.',
    },
  },
  mistral: {
    shortName: 'Mistral AI',
    tag: { fa: 'پلن رایگان اروپایی', en: 'Free Experiment Tier' },
    url: 'https://console.mistral.ai/api-keys',
    keyPlaceholder: '...',
    btnLabel: { fa: 'دریافت کلید رایگان Mistral', en: 'Get Free Mistral Key' },
    note: {
      fa: 'سرویس اروپایی با پلن آزمایشی رایگان و دقت بالا در استخراج ساختار کتاب.',
      en: 'European AI provider with free Experiment tier and clean JSON extraction.',
    },
  },
  custom: {
    shortName: 'Custom / FreeLLMAPI',
    tag: { fa: 'freellmapi / Ollama', en: 'freellmapi / Ollama' },
    url: 'https://github.com/tashfeenahmed/freellmapi',
    keyPlaceholder: 'Optional API key...',
    btnLabel: { fa: 'مشاهده پروژه FreeLLMAPI', en: 'View FreeLLMAPI on GitHub' },
    note: {
      fa: 'اتصال به روتر FreeLLMAPI، Ollama محلی یا هر سرور سازگار با OpenAI.',
      en: 'Connect to FreeLLMAPI router, local Ollama, LM Studio, or any OpenAI-compatible /v1 endpoint.',
    },
  },
};

function cloneConfigs(src: ProviderConfigMap): ProviderConfigMap {
  return {
    groq: { ...src.groq },
    cerebras: { ...src.cerebras },
    gemini: { ...src.gemini },
    openrouter: { ...src.openrouter },
    mistral: { ...src.mistral },
    custom: { ...src.custom },
  };
}

export function SettingsDialog({
  open,
  onClose,
  lang,
  isSignedIn,
  primaryProvider,
  configs,
  healthMap,
  onUpdateHealth,
  theme,
  onSave,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draftProvider, setDraftProvider] = useState<AiProvider>(primaryProvider);
  const [draftConfigs, setDraftConfigs] = useState<ProviderConfigMap>(() => cloneConfigs(configs));
  const [draftTheme, setDraftTheme] = useState<ThemePreference>(theme);
  const [liveModelsMap, setLiveModelsMap] = useState<Partial<Record<AiProvider, RemoteGeminiModel[]>>>({});
  const [loadingModels, setLoadingModels] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [testingOne, setTestingOne] = useState(false);
  const [checkingAll, setCheckingAll] = useState(false);
  const t = translations[lang];

  useEffect(() => {
    if (open) {
      setDraftProvider(primaryProvider);
      setDraftConfigs(cloneConfigs(configs));
      setDraftTheme(theme);
      setShowKey(false);
    }
  }, [open, primaryProvider, configs, theme]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  // Automatically load clean active models for whichever provider is selected when a key is present
  useEffect(() => {
    const key = draftConfigs[draftProvider].apiKey.trim();
    const existing = liveModelsMap[draftProvider];
    if (!open || draftProvider === 'custom' || key.length <= 15 || (existing && existing.length > 0)) {
      return;
    }
    let cancelled = false;
    setLoadingModels(true);
    void fetchAvailableProviderModels(draftProvider, key)
      .then((models) => {
        if (cancelled || models.length === 0) return;
        setLiveModelsMap((prev) => ({ ...prev, [draftProvider]: models }));
        setDraftConfigs((prev) => {
          const cur = prev[draftProvider].model;
          if (models.some((m) => m.id === cur)) return prev;
          const preferred =
            models.find((m) => m.id === DEFAULT_PROVIDER_CONFIGS[draftProvider].model) || models[0];
          if (!preferred) return prev;
          return {
            ...prev,
            [draftProvider]: { ...prev[draftProvider], model: preferred.id },
          };
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingModels(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, draftProvider, draftConfigs, liveModelsMap]);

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

  const currentCred = draftConfigs[draftProvider];
  const pMeta = PROVIDER_META[draftProvider];

  const updateCurrentCred = (patch: Partial<{ apiKey: string; model: string; baseUrl: string }>) => {
    setDraftConfigs((prev) => ({
      ...prev,
      [draftProvider]: {
        ...prev[draftProvider],
        ...patch,
      },
    }));
  };

  const handleRefreshProviderModels = async () => {
    if (draftProvider === 'custom' || !currentCred.apiKey.trim()) return;
    setLoadingModels(true);
    try {
      const models = await fetchAvailableProviderModels(draftProvider, currentCred.apiKey);
      if (models.length > 0) {
        setLiveModelsMap((prev) => ({ ...prev, [draftProvider]: models }));
        if (!models.some((m) => m.id === currentCred.model)) {
          const preferred =
            models.find((m) => m.id === DEFAULT_PROVIDER_CONFIGS[draftProvider].model) || models[0];
          if (preferred) updateCurrentCred({ model: preferred.id });
        }
      }
    } finally {
      setLoadingModels(false);
    }
  };

  const handleTestThisProvider = async () => {
    setTestingOne(true);
    try {
      let credToTest = { ...currentCred };
      if (draftProvider !== 'custom' && credToTest.apiKey.trim()) {
        const models = await fetchAvailableProviderModels(draftProvider, credToTest.apiKey);
        if (models.length > 0) {
          setLiveModelsMap((prev) => ({ ...prev, [draftProvider]: models }));
          if (!models.some((m) => m.id === credToTest.model)) {
            const preferred =
              models.find((m) => m.id === DEFAULT_PROVIDER_CONFIGS[draftProvider].model) || models[0];
            if (preferred) {
              credToTest = { ...credToTest, model: preferred.id };
              updateCurrentCred({ model: preferred.id });
            }
          }
        }
      }

      const res = await checkProviderHealth(draftProvider, credToTest);
      onUpdateHealth({ ...healthMap, [draftProvider]: res });
    } finally {
      setTestingOne(false);
    }
  };

  const handleCheckAllKeys = async () => {
    const targets = ALL_PROVIDERS.filter((p) => {
      const c = draftConfigs[p];
      if (p === 'custom') return Boolean(c.baseUrl?.trim() && c.model.trim());
      return Boolean(c.apiKey.trim());
    });
    if (targets.length === 0) return;

    setCheckingAll(true);
    try {
      const results = await Promise.all(
        targets.map(async (p) => ({
          provider: p,
          health: await checkProviderHealth(p, draftConfigs[p]),
        }))
      );
      const nextHealth = { ...healthMap };
      for (const r of results) {
        nextHealth[r.provider] = r.health;
      }
      onUpdateHealth(nextHealth);
    } finally {
      setCheckingAll(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cloneConfigs(draftConfigs);
    for (const p of ALL_PROVIDERS) {
      cleaned[p].apiKey = cleaned[p].apiKey.trim();
      cleaned[p].model = cleaned[p].model.trim() || DEFAULT_PROVIDER_CONFIGS[p].model;
      if (cleaned[p].baseUrl !== undefined) {
        cleaned[p].baseUrl = cleaned[p].baseUrl?.trim();
      }
    }
    onSave({
      primaryProvider: draftProvider,
      configs: cleaned,
      theme: draftTheme,
    });
    dialogRef.current?.close();
  };

  const configuredProviders = ALL_PROVIDERS.filter((p) =>
    p === 'custom'
      ? Boolean(draftConfigs[p].baseUrl?.trim() && draftConfigs[p].model.trim())
      : Boolean(draftConfigs[p].apiKey.trim())
  );

  const activeHealth = healthMap[draftProvider];
  const staticModels = PROVIDER_MODELS[draftProvider];
  const currentLiveModels = liveModelsMap[draftProvider] || [];
  const hasLiveModels = draftProvider !== 'custom' && currentLiveModels.length > 0;
  const staticHasCurrent = staticModels.some((m) => m.id === currentCred.model);

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-xl"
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
        <div className="banner banner-info">
          <div className="banner-content">
            <Activity size={16} aria-hidden="true" />
            <span>
              {lang === 'fa'
                ? 'هر سرویس کلید مخصوص خودش را جداگانه ذخیره می‌کند! اگر بیش از ۱ کلید وارد کنید، در صورت قطعی یا شلوغی سرویس اول، برنامه خودکار به سرویس پشتیبان بعدی منتقل می‌شود.'
                : 'Each provider stores its own key independently! Add 2+ free keys to enable automatic instant failover whenever one provider times out or hits a rate limit.'}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-teal btn-sm"
            disabled={configuredProviders.length === 0 || checkingAll}
            onClick={() => void handleCheckAllKeys()}
          >
            {checkingAll ? (
              <Loader2 size={14} className="spin" aria-hidden="true" />
            ) : (
              <Wifi size={14} aria-hidden="true" />
            )}
            <span>
              {lang === 'fa'
                ? `بررسی همه کلیدها (${configuredProviders.length})`
                : `Check All Keys (${configuredProviders.length})`}
            </span>
          </button>
        </div>

        {/* 6-Provider Selector Grid */}
        <fieldset className="field-group">
          <legend className="field-label">
            {lang === 'fa'
              ? 'انتخاب سرویس‌دهنده و اولویت اول (کلیک برای ویرایش کلید هر سرویس):'
              : 'Select Primary AI Provider (click any card to configure its own key):'}
          </legend>
          <div className="provider-grid">
            {ALL_PROVIDERS.map((p) => {
              const meta = PROVIDER_META[p];
              const isConfigured =
                p === 'custom'
                  ? Boolean(draftConfigs[p].baseUrl?.trim() && draftConfigs[p].model.trim())
                  : Boolean(draftConfigs[p].apiKey.trim());
              const h = healthMap[p];
              const isSelected = draftProvider === p;

              return (
                <button
                  key={p}
                  type="button"
                  className={`provider-chip ${isSelected ? 'is-active' : ''}`}
                  onClick={() => {
                    setDraftProvider(p);
                    setShowKey(false);
                  }}
                >
                  <div className="provider-chip-top">
                    <strong>{meta.shortName}</strong>
                    {isConfigured && (
                      <span
                        className={`key-dot ${
                          h ? (h.ok ? 'is-ok' : 'is-err') : 'is-saved'
                        }`}
                        title={
                          h
                            ? h.ok
                              ? `OK (${h.latencyMs}ms)`
                              : h.error
                            : lang === 'fa'
                              ? 'کلید ذخیره شده'
                              : 'Key saved'
                        }
                      />
                    )}
                  </div>
                  <span className="provider-chip-tag">{meta.tag[lang]}</span>
                </button>
              );
            })}
          </div>
          <p className="field-help">{pMeta.note[lang]}</p>
        </fieldset>

        {/* Per-Provider Credential Fields (Isolated per draftProvider!) */}
        <div className="provider-editor-box">
          {draftProvider === 'custom' && (
            <div className="field-group">
              <label htmlFor="custom-base-url" className="field-label">
                {lang === 'fa' ? 'آدرس Base URL (مثال: FreeLLMAPI یا Ollama)' : 'Custom OpenAI-Compatible Base URL'}
              </label>
              <input
                id="custom-base-url"
                type="url"
                dir="ltr"
                placeholder="http://localhost:8000/v1"
                value={currentCred.baseUrl || ''}
                onChange={(e) => updateCurrentCred({ baseUrl: e.target.value })}
                className="text-input"
              />
            </div>
          )}

          <div className="field-group">
            <label htmlFor="provider-api-key" className="field-label">
              {lang === 'fa'
                ? `کلید API اختصاصی برای ${pMeta.shortName}`
                : `${pMeta.shortName} API Key`}
            </label>
            <div className="input-with-actions">
              <input
                id="provider-api-key"
                key={`key-input-${draftProvider}`}
                type={showKey ? 'text' : 'password'}
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                placeholder={pMeta.keyPlaceholder}
                value={currentCred.apiKey}
                onChange={(e) => updateCurrentCred({ apiKey: e.target.value })}
                className="text-input"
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
                disabled={(!currentCred.apiKey.trim() && draftProvider !== 'custom') || testingOne}
                onClick={() => void handleTestThisProvider()}
              >
                {testingOne ? (
                  <Loader2 size={14} className="spin" aria-hidden="true" />
                ) : (
                  <Wifi size={14} aria-hidden="true" />
                )}
                <span>{lang === 'fa' ? 'تست این سرویس' : 'Test This'}</span>
              </button>
            </div>
          </div>

          <div className="field-group">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <label htmlFor="provider-model" className="field-label">
                {lang === 'fa' ? `مدل ${pMeta.shortName}` : `${pMeta.shortName} Model`}
              </label>
              {draftProvider !== 'custom' && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={!currentCred.apiKey.trim() || loadingModels}
                  onClick={() => void handleRefreshProviderModels()}
                >
                  <RefreshCw size={13} className={loadingModels ? 'spin' : ''} aria-hidden="true" />
                  <span>{lang === 'fa' ? 'دریافت مدل‌های فعال' : 'Refresh Active Models'}</span>
                </button>
              )}
            </div>

            {draftProvider === 'custom' ? (
              <input
                id="provider-model"
                type="text"
                dir="ltr"
                placeholder="gpt-4o-mini / llama-3.3-70b / qwen2.5:14b"
                value={currentCred.model}
                onChange={(e) => updateCurrentCred({ model: e.target.value })}
                className="text-input"
              />
            ) : (
              <select
                id="provider-model"
                dir="ltr"
                value={currentCred.model}
                onChange={(e) => updateCurrentCred({ model: e.target.value })}
                className="text-input"
              >
                {hasLiveModels ? (
                  currentLiveModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName === m.id ? m.id : `${m.displayName} (${m.id})`}
                    </option>
                  ))
                ) : (
                  <>
                    {!staticHasCurrent && <option value={currentCred.model}>{currentCred.model}</option>}
                    {staticModels.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label[lang]}
                      </option>
                    ))}
                  </>
                )}
              </select>
            )}
          </div>

          {activeHealth && (
            <div className={`banner ${activeHealth.ok ? 'banner-success' : 'banner-error'}`}>
              <div className="banner-content">
                {activeHealth.ok ? (
                  <CheckCircle2 size={16} aria-hidden="true" />
                ) : (
                  <AlertCircle size={16} aria-hidden="true" />
                )}
                <span>
                  {activeHealth.ok
                    ? lang === 'fa'
                      ? `متصل و آماده! سرعت پاسخ: ${activeHealth.latencyMs}ms${
                          activeHealth.remainingRequests
                            ? ` • درخواست باقی‌مانده: ${activeHealth.remainingRequests}`
                            : ''
                        }${
                          activeHealth.remainingTokens
                            ? ` • توکن باقی‌مانده: ${activeHealth.remainingTokens}`
                            : ''
                        }`
                      : `Ready! Latency: ${activeHealth.latencyMs}ms${
                          activeHealth.remainingRequests
                            ? ` • Remaining req: ${activeHealth.remainingRequests}`
                            : ''
                        }${
                          activeHealth.remainingTokens
                            ? ` • Remaining tokens: ${activeHealth.remainingTokens}`
                            : ''
                        }`
                    : `${lang === 'fa' ? 'خطا: ' : 'Error: '}${activeHealth.error}`}
                </span>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <a
              href={pMeta.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-teal btn-sm"
            >
              <span>{pMeta.btnLabel[lang]}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            <span className="field-help">
              <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginInlineEnd: 4, color: isSignedIn ? 'var(--teal)' : undefined }} aria-hidden="true" />
              {isSignedIn
                ? lang === 'fa'
                  ? 'به‌صورت خصوصی در حساب کاربری شما همگام‌سازی و ذخیره می‌شود'
                  : 'Privately synced across your devices in your account'
                : lang === 'fa'
                  ? 'در مرورگر ذخیره می‌شود (با ورود به حساب، روی همه دستگاه‌ها همگام می‌شود)'
                  : 'Saved in this browser (sign in to sync privately across devices)'}
            </span>
          </div>
        </div>

        {/* Summary of All Checked Keys */}
        {Object.keys(healthMap).length > 0 && (
          <div className="info-box">
            <strong className="info-box-title">
              {lang === 'fa' ? 'وضعیت و سرعت سرویس‌های بررسی‌شده:' : 'Checked Providers Speed & Quota Status:'}
            </strong>
            <div className="health-summary-list">
              {ALL_PROVIDERS.map((p) => {
                const h = healthMap[p];
                if (!h) return null;
                return (
                  <div key={p} className={`health-row ${h.ok ? 'is-ok' : 'is-err'}`}>
                    <strong>{PROVIDER_META[p].shortName}</strong>
                    <span>
                      {h.ok
                        ? `${h.latencyMs}ms${h.remainingRequests ? ` • ${h.remainingRequests} req left` : ''}`
                        : h.error}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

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
