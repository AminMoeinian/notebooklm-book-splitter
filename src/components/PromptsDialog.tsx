import { useEffect, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Check,
  Copy,
  Download,
  FileText,
  GraduationCap,
  Headphones,
  Layers,
  MessageSquareText,
  Network,
  Presentation,
  Search,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { Language } from '../types';
import { translations } from '../i18n';
import {
  promptTemplates,
  type PromptAudience,
  type PromptCategory,
} from '../data/prompts';

interface PromptsDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export function PromptsDialog({ open, onClose, lang }: PromptsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeCategory, setActiveCategory] = useState<PromptCategory>('slides');
  const [audienceFilter, setAudienceFilter] = useState<'all' | 'student' | 'professor'>('all');
  const [searchQuery, setSearchQuery] = useState('');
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

  const categories: Array<{ id: PromptCategory; label: string; icon: typeof Presentation; count: number }> = [
    {
      id: 'chat',
      label: lang === 'fa' ? 'چت و معلم خصوصی' : 'Chat & Tutor',
      icon: MessageSquareText,
      count: promptTemplates.filter((p) => p.category === 'chat').length,
    },
    {
      id: 'slides',
      label: lang === 'fa' ? 'اسلایدها (Slide Deck)' : 'Slide Deck',
      icon: Presentation,
      count: promptTemplates.filter((p) => p.category === 'slides').length,
    },
    {
      id: 'audio',
      label: lang === 'fa' ? 'پادکست (Audio)' : 'Audio Overview',
      icon: Headphones,
      count: promptTemplates.filter((p) => p.category === 'audio').length,
    },
    {
      id: 'video',
      label: lang === 'fa' ? 'ویدیو (Video)' : 'Video Overview',
      icon: Video,
      count: promptTemplates.filter((p) => p.category === 'video').length,
    },
    {
      id: 'mindmap',
      label: lang === 'fa' ? 'نقشه ذهنی (Mind Map)' : 'Mind Map',
      icon: Network,
      count: promptTemplates.filter((p) => p.category === 'mindmap').length,
    },
    {
      id: 'reports',
      label: lang === 'fa' ? 'گزارش و آزمون (Reports)' : 'Reports & Guides',
      icon: FileText,
      count: promptTemplates.filter((p) => p.category === 'reports').length,
    },
    {
      id: 'flashcards',
      label: lang === 'fa' ? 'فلش‌کارت و کوییز' : 'Flashcards & Quiz',
      icon: Layers,
      count: promptTemplates.filter((p) => p.category === 'flashcards').length,
    },
  ];

  const q = searchQuery.trim().toLowerCase();
  const filtered = promptTemplates.filter((p) => {
    if (!q && p.category !== activeCategory) return false;
    if (audienceFilter !== 'all' && p.audience !== audienceFilter && p.audience !== 'both') {
      return false;
    }
    if (q) {
      const hay = `${p.title[lang]} ${p.subtitle[lang]} ${p.text[lang]}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  const audienceLabel = (aud: PromptAudience) => {
    if (aud === 'professor') return lang === 'fa' ? 'ویژه استاد / پژوهشگر' : 'Professor / Researcher';
    if (aud === 'student') return lang === 'fa' ? 'ویژه دانشجو' : 'Student';
    return lang === 'fa' ? 'استاد و دانشجو' : 'All Learners';
  };

  const handleCopy = async (id: string, text: string) => {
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
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  const handleDownloadHandbook = () => {
    const lines: string[] = [
      lang === 'fa'
        ? `دفترچه کامل پرامپت‌های Notebook Assistant (${promptTemplates.length} پرامپت بر اساس محصولات NotebookLM)`
        : `Complete Notebook Assistant Prompt Handbook (${promptTemplates.length} Prompts by NotebookLM Product)`,
      '='.repeat(65),
      '',
    ];

    for (const cat of categories) {
      lines.push(`\n## ${cat.label}\n${'-'.repeat(40)}`);
      for (const p of promptTemplates.filter((x) => x.category === cat.id)) {
        lines.push(`\n### ${p.title[lang]} [${audienceLabel(p.audience)}]`);
        lines.push(p.subtitle[lang]);
        lines.push(p.text[lang]);
      }
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = lang === 'fa' ? 'NotebookAssistant_Prompts_FA.txt' : 'NotebookAssistant_Prompts_EN.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-xl"
      aria-labelledby="prompts-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="prompts-dialog-title" className="dialog-title">
          <BookOpenCheck size={20} aria-hidden="true" />
          <span>
            {lang === 'fa'
              ? `کتابخانه پرامپت‌های NotebookLM (${promptTemplates.length} پرامپت)`
              : `NotebookLM Product Prompt Library (${promptTemplates.length} Prompts)`}
          </span>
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

        {/* Search + Role Filter */}
        <div className="prompts-toolbar">
          <div className="search-input-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'fa'
                  ? 'جستجو بین همه ۲۸ پرامپت (مثلاً: اسلاید، نقد، امتحان، ویدیو)...'
                  : 'Search across all 28 prompts (e.g., slides, exam, debate, video)...'
              }
              className="text-input search-input"
            />
          </div>

          <div className="audience-pills">
            <button
              type="button"
              className={`audience-pill ${audienceFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setAudienceFilter('all')}
            >
              <Users size={13} aria-hidden="true" />
              <span>{lang === 'fa' ? 'همه' : 'All'}</span>
            </button>
            <button
              type="button"
              className={`audience-pill ${audienceFilter === 'professor' ? 'is-active' : ''}`}
              onClick={() => setAudienceFilter('professor')}
            >
              <UserCheck size={13} aria-hidden="true" />
              <span>{lang === 'fa' ? 'استاد / پژوهشگر' : 'Professor'}</span>
            </button>
            <button
              type="button"
              className={`audience-pill ${audienceFilter === 'student' ? 'is-active' : ''}`}
              onClick={() => setAudienceFilter('student')}
            >
              <GraduationCap size={13} aria-hidden="true" />
              <span>{lang === 'fa' ? 'دانشجو / مطالعه آزاد' : 'Student'}</span>
            </button>
          </div>
        </div>

        {/* NotebookLM Output Product Tabs */}
        {!q && (
          <div className="prompt-tabs" role="tablist" aria-label="NotebookLM output products">
            {categories.map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeCategory === id}
                className={`prompt-tab ${activeCategory === id ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(id)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{label}</span>
                <span className="tab-count">{count}</span>
              </button>
            ))}
          </div>
        )}

        <div className="prompt-cards">
          {filtered.length === 0 ? (
            <p className="field-help" style={{ textAlign: 'center', padding: '1.5rem' }}>
              {lang === 'fa' ? 'پرامپتی با این جستجو پیدا نشد.' : 'No prompts match your search.'}
            </p>
          ) : (
            filtered.map((item) => {
              const isCopied = copiedId === item.id;
              return (
                <div key={item.id} className="prompt-card">
                  <div className="prompt-card-header">
                    <div>
                      <div className="prompt-title-row">
                        <h2>{item.title[lang]}</h2>
                        <span className={`aud-badge aud-${item.audience}`}>
                          {audienceLabel(item.audience)}
                        </span>
                      </div>
                      <p className="prompt-sub">{item.subtitle[lang]}</p>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${isCopied ? 'btn-success' : 'btn-teal'}`}
                      onClick={() => void handleCopy(item.id, item.text[lang])}
                    >
                      {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      <span>{isCopied ? t.copiedBtn : t.copyBtn}</span>
                    </button>
                  </div>
                  <p className="prompt-text">{item.text[lang]}</p>
                </div>
              );
            })
          )}
        </div>

        <div className="dialog-footer dialog-footer-spread">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleDownloadHandbook}
          >
            <Download size={15} aria-hidden="true" />
            <span>
              {lang === 'fa'
                ? `دانلود کل ${promptTemplates.length} پرامپت (.txt)`
                : `Download All ${promptTemplates.length} Prompts (.txt)`}
            </span>
          </button>

          <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.close()}>
            {t.closeBtn}
          </button>
        </div>
      </div>
    </dialog>
  );
}
