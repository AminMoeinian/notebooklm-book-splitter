import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Quote, X } from 'lucide-react';
import type { DocumentCitation, Language } from '../types';
import { formatCitations } from '../lib/knowledgeMap';

interface CitationDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  citation: DocumentCitation;
  onChangeCitation: (next: DocumentCitation) => void;
}

export function CitationDialog({
  open,
  onClose,
  lang,
  citation,
  onChangeCitation,
}: CitationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  const formatted = formatCitations(citation);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-wide"
      aria-labelledby="citation-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="citation-dialog-title" className="dialog-title">
          <Quote size={20} aria-hidden="true" />
          <span>{lang === 'fa' ? 'استخراج و تولید استناد علمی (Citation)' : 'Academic Citation Generator'}</span>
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
        <div className="citation-form-grid">
          <div className="field-group">
            <label htmlFor="cite-title" className="field-label">
              {lang === 'fa' ? 'عنوان اثر' : 'Title'}
            </label>
            <input
              id="cite-title"
              type="text"
              dir="auto"
              value={citation.title}
              onChange={(e) => onChangeCitation({ ...citation, title: e.target.value })}
              className="text-input"
            />
          </div>

          <div className="field-group">
            <label htmlFor="cite-author" className="field-label">
              {lang === 'fa' ? 'نویسنده(ها)' : 'Author(s)'}
            </label>
            <input
              id="cite-author"
              type="text"
              dir="auto"
              placeholder={lang === 'fa' ? 'مثلاً: رضایی، علی' : 'e.g., Smith, J.'}
              value={citation.author}
              onChange={(e) => onChangeCitation({ ...citation, author: e.target.value })}
              className="text-input"
            />
          </div>

          <div className="field-group">
            <label htmlFor="cite-year" className="field-label">
              {lang === 'fa' ? 'سال انتشار' : 'Year'}
            </label>
            <input
              id="cite-year"
              type="text"
              dir="ltr"
              value={citation.year}
              onChange={(e) => onChangeCitation({ ...citation, year: e.target.value })}
              className="text-input"
            />
          </div>

          <div className="field-group">
            <label htmlFor="cite-publisher" className="field-label">
              {lang === 'fa' ? 'ناشر / دانشگاه' : 'Publisher'}
            </label>
            <input
              id="cite-publisher"
              type="text"
              dir="auto"
              value={citation.publisher}
              onChange={(e) => onChangeCitation({ ...citation, publisher: e.target.value })}
              className="text-input"
            />
          </div>
        </div>

        {(
          [
            { key: 'apa', label: 'APA 7th', value: formatted.apa },
            { key: 'ieee', label: 'IEEE', value: formatted.ieee },
            { key: 'chicago', label: 'Chicago', value: formatted.chicago },
            { key: 'bibtex', label: 'BibTeX (.bib)', value: formatted.bibtex },
          ] as const
        ).map((item) => {
          const isCopied = copiedKey === item.key;
          return (
            <div key={item.key} className="prompt-card">
              <div className="prompt-card-header">
                <h2>{item.label}</h2>
                <button
                  type="button"
                  className={`btn btn-sm ${isCopied ? 'btn-success' : 'btn-teal'}`}
                  onClick={() => void handleCopy(item.key, item.value)}
                >
                  {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  <span>{isCopied ? (lang === 'fa' ? 'کپی شد!' : 'Copied!') : lang === 'fa' ? 'کپی' : 'Copy'}</span>
                </button>
              </div>
              <p className="prompt-text" dir="ltr" style={{ fontFamily: item.key === 'bibtex' ? 'monospace' : undefined }}>
                {item.value}
              </p>
            </div>
          );
        })}

        <div className="dialog-footer">
          <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.close()}>
            {lang === 'fa' ? 'بستن' : 'Close'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
