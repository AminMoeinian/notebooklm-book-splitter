import { useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Check, Copy, X } from 'lucide-react';
import type { Language } from '../types';
import { translations } from '../i18n';

interface PromptsDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export function PromptsDialog({ open, onClose, lang }: PromptsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const t = translations[lang];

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

  const prompts = [
    { id: 'tutor', title: t.promptTutorTitle, text: t.promptTutorText },
    { id: 'slides', title: t.promptSlidesTitle, text: t.promptSlidesText },
    { id: 'audio', title: t.promptAudioTitle, text: t.promptAudioText },
  ];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-wide"
      aria-labelledby="prompts-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="prompts-dialog-title" className="dialog-title">
          <BookOpenCheck size={20} aria-hidden="true" />
          <span>{t.promptsTitle}</span>
        </h1>
        <button
          type="button"
          className="icon-btn"
          aria-label={t.closeBtn}
          onClick={() => dialogRef.current?.close()}
          autoFocus
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="dialog-body">
        <p className="field-help">{t.promptsIntro}</p>

        <div className="prompt-cards">
          {prompts.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div key={item.id} className="prompt-card">
                <div className="prompt-card-header">
                  <h2>{item.title}</h2>
                  <button
                    type="button"
                    className={`btn btn-sm ${isCopied ? 'btn-success' : 'btn-secondary'}`}
                    onClick={() => handleCopy(item.id, item.text)}
                  >
                    {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    <span>{isCopied ? t.copiedBtn : t.copyBtn}</span>
                  </button>
                </div>
                <p className="prompt-text">{item.text}</p>
              </div>
            );
          })}
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.close()}>
            {t.closeBtn}
          </button>
        </div>
      </div>
    </dialog>
  );
}
