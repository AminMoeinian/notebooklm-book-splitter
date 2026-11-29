import { useEffect, useRef, useState } from 'react';
import { ExternalLink, KeyRound, Monitor, Moon, Sun, X } from 'lucide-react';
import type { GeminiModel, Language, ThemePreference } from '../types';
import { translations } from '../i18n';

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
  const t = translations[lang];

  useEffect(() => {
    if (open) {
      setDraftKey(apiKey);
      setDraftModel(model);
      setDraftTheme(theme);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      apiKey: draftKey.trim(),
      model: draftModel,
      theme: draftTheme,
    });
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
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
          <input
            id="gemini-api-key"
            type="password"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            placeholder={t.geminiKeyPlaceholder}
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            className="text-input"
            autoFocus
          />
          <p className="field-help">{t.geminiKeyHelp}</p>

          <div className="info-box">
            <ul className="steps-list">
              <li>{t.geminiKeyStep1}</li>
              <li>{t.geminiKeyStep2}</li>
              <li>{t.geminiKeyStep3}</li>
            </ul>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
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
            dir="ltr"
            value={draftModel}
            onChange={(e) => setDraftModel(e.target.value as GeminiModel)}
            className="text-input"
          >
            <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended • Fast & Free Tier)</option>
            <option value="gemini-2.5-pro">gemini-2.5-pro (Highest Accuracy)</option>
            <option value="gemini-2.0-flash">gemini-2.0-flash (Fallback)</option>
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
