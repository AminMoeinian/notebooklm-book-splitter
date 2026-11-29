import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  Check,
  Copy,
  Download,
  GraduationCap,
  Headphones,
  HelpCircle,
  Presentation,
  SearchCheck,
  UserCheck,
  Users,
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

  const categories: Array<{ id: PromptCategory; label: string; icon: typeof BookOpen; count: number }> = [
    {
      id: 'study',
      label: lang === 'fa' ? 'مطالعه تدریجی و آزاد' : 'Gradual & Free Study',
      icon: BookOpen,
      count: promptTemplates.filter((p) => p.category === 'study').length,
    },
    {
      id: 'slides',
      label: lang === 'fa' ? 'ساخت اسلاید حرفه‌ای' : 'Slide Deck Prompts',
      icon: Presentation,
      count: promptTemplates.filter((p) => p.category === 'slides').length,
    },
    {
      id: 'analysis',
      label: lang === 'fa' ? 'تحلیل و پژوهش' : 'Analysis & Research',
      icon: SearchCheck,
      count: promptTemplates.filter((p) => p.category === 'analysis').length,
    },
    {
      id: 'questions',
      label: lang === 'fa' ? 'سوال، امتحان و بحث' : 'Quizzes & Exam Bank',
      icon: HelpCircle,
      count: promptTemplates.filter((p) => p.category === 'questions').length,
    },
    {
      id: 'audio',
      label: lang === 'fa' ? 'پادکست آموزشی' : 'Audio Overviews',
      icon: Headphones,
      count: promptTemplates.filter((p) => p.category === 'audio').length,
    },
  ];

  const filtered = promptTemplates.filter((p) => {
    if (p.category !== activeCategory) return false;
    if (audienceFilter === 'all') return true;
    return p.audience === audienceFilter || p.audience === 'both';
  });

  const audienceLabel = (aud: PromptAudience) => {
    if (aud === 'professor') return lang === 'fa' ? 'ویژه استاد' : 'Professor';
    if (aud === 'student') return lang === 'fa' ? 'ویژه دانشجو' : 'Student';
    return lang === 'fa' ? 'استاد و دانشجو' : 'Professor & Student';
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Fallback for older browsers without clipboard API
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    }
  };

  const handleDownloadHandbook = () => {
    const lines: string[] = [
      lang === 'fa'
        ? 'دفترچه کامل پرامپت‌های دستیار آموزشی NotebookLM'
        : 'Complete NotebookLM Academic Prompt Handbook',
      '='.repeat(60),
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
    a.download = lang === 'fa' ? 'NotebookLM_Prompts_FA.txt' : 'NotebookLM_Prompts_EN.txt';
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

        {/* Category Tabs */}
        <div className="prompt-tabs" role="tablist" aria-label="Prompt categories">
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

        {/* Audience Filter */}
        <div className="audience-bar">
          <span className="audience-label">
            {lang === 'fa' ? 'مخاطب:' : 'Role:'}
          </span>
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
              <span>{lang === 'fa' ? 'استاد دانشگاه' : 'Professor'}</span>
            </button>
            <button
              type="button"
              className={`audience-pill ${audienceFilter === 'student' ? 'is-active' : ''}`}
              onClick={() => setAudienceFilter('student')}
            >
              <GraduationCap size={13} aria-hidden="true" />
              <span>{lang === 'fa' ? 'دانشجو / مطالعه آزاد' : 'Student / Self-Study'}</span>
            </button>
          </div>
        </div>

        <div className="prompt-cards">
          {filtered.map((item) => {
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
          })}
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
                ? 'دانلود کل ۲۱ پرامپت (فایل متنی)'
                : 'Download All 21 Prompts (.txt)'}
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
