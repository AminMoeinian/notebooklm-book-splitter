import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  FileArchive,
  FileText,
  Globe,
  Layers,
  Loader2,
  Plus,
  Scissors,
  Settings,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type {
  ChapterItem,
  ExportProgress,
  GeminiModel,
  Language,
  PdfMeta,
  ThemePreference,
} from './types';
import { translations } from './i18n';
import {
  createChapterId,
  createFixedPageChunks,
  extractChaptersFromBookmarks,
  extractContextForGemini,
  loadPdfDocument,
  type PdfJsDocument,
} from './lib/pdfAnalyzer';
import { detectChaptersWithGemini, type GeminiSplitMode } from './lib/geminiService';
import { downloadSingleChapter, exportChaptersAsZip } from './lib/pdfSplitter';
import { ChapterTable } from './components/ChapterTable';
import { SettingsDialog } from './components/SettingsDialog';
import { PromptsDialog } from './components/PromptsDialog';

const STORAGE_LANG = 'nlm_splitter_lang';
const STORAGE_KEY = 'nlm_splitter_gemini_key';
const STORAGE_MODEL = 'nlm_splitter_gemini_model';
const STORAGE_SCHEME = 'color-scheme';

function applyColorScheme(pref: ThemePreference): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = pref === 'system' ? 'light dark' : pref;
  }
  try {
    if (pref === 'system') {
      localStorage.removeItem(STORAGE_SCHEME);
    } else {
      localStorage.setItem(STORAGE_SCHEME, pref);
    }
  } catch {
    // Ignore storage errors
  }
}

function readStoredTheme(): ThemePreference {
  try {
    const val = localStorage.getItem(STORAGE_SCHEME);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore
  }
  return 'system';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem(STORAGE_LANG) === 'en' ? 'en' : 'fa';
    } catch {
      return 'fa';
    }
  });

  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [model, setModel] = useState<GeminiModel>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MODEL);
      if (saved === 'gemini-2.5-pro' || saved === 'gemini-2.0-flash') return saved;
    } catch {
      // Ignore
    }
    return 'gemini-2.5-flash';
  });

  const [theme, setTheme] = useState<ThemePreference>(readStoredTheme);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);

  const [pdfMeta, setPdfMeta] = useState<PdfMeta | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [pagesPerChunk, setPagesPerChunk] = useState(25);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportDone, setExportDone] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfBytesRef = useRef<Uint8Array | null>(null);
  const pdfDocRef = useRef<PdfJsDocument | null>(null);
  const bookmarksRef = useRef<ChapterItem[]>([]);

  const t = translations[lang];

  // Sync HTML lang & dir attributes
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_LANG, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  // Keep theme synced across tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_SCHEME) {
        const next: ThemePreference =
          e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
        setTheme(next);
        applyColorScheme(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleSaveSettings = useCallback(
    (next: { apiKey: string; model: GeminiModel; theme: ThemePreference }) => {
      setApiKey(next.apiKey);
      setModel(next.model);
      setTheme(next.theme);
      applyColorScheme(next.theme);
      try {
        localStorage.setItem(STORAGE_KEY, next.apiKey);
        localStorage.setItem(STORAGE_MODEL, next.model);
      } catch {
        // Ignore
      }
    },
    []
  );

  const handleFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setExportDone(false);
      setIsLoadingPdf(true);

      try {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const doc = await loadPdfDocument(bytes);

        pdfBytesRef.current = bytes;
        pdfDocRef.current = doc;

        const bookmarkChapters = await extractChaptersFromBookmarks(doc, lang);
        bookmarksRef.current = bookmarkChapters;

        const hasBookmarks = bookmarkChapters.length > 0;
        setPdfMeta({
          fileName: file.name,
          fileSize: file.size,
          pageCount: doc.numPages,
          hasBookmarks,
        });

        if (hasBookmarks) {
          setChapters(bookmarkChapters);
        } else {
          setChapters(createFixedPageChunks(doc.numPages, pagesPerChunk, lang));
        }
      } catch {
        setErrorMsg(t.invalidPdfError);
        setPdfMeta(null);
        setChapters([]);
      } finally {
        setIsLoadingPdf(false);
      }
    },
    [lang, pagesPerChunk, t.invalidPdfError]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))) {
      void handleFile(file);
    }
  };

  const handleUseBookmarks = () => {
    if (bookmarksRef.current.length > 0) {
      setErrorMsg(null);
      setChapters(bookmarksRef.current.map((c) => ({ ...c, id: createChapterId() })));
    }
  };

  const handleFixedChunks = () => {
    if (!pdfMeta) return;
    setErrorMsg(null);
    setChapters(createFixedPageChunks(pdfMeta.pageCount, pagesPerChunk, lang));
  };

  const handleAiDetect = async (mode: GeminiSplitMode) => {
    if (!pdfDocRef.current || !pdfMeta) return;
    if (!apiKey.trim()) {
      setSettingsOpen(true);
      return;
    }

    setErrorMsg(null);
    setExportDone(false);
    setAiStatus(t.aiAnalyzing);

    try {
      const ctx = await extractContextForGemini(pdfDocRef.current);
      if (ctx.isLikelyScanned) {
        setAiStatus(t.aiAnalyzingScanned);
      }
      const detected = await detectChaptersWithGemini({
        apiKey,
        model,
        mode,
        context: ctx,
      });
      setChapters(detected);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(`${t.aiErrorPrefix}${msg}`);
    } finally {
      setAiStatus(null);
    }
  };

  const handleUpdateChapter = (id: string, patch: Partial<ChapterItem>) => {
    setChapters((prev) => prev.map((ch) => (ch.id === id ? { ...ch, ...patch } : ch)));
  };

  const handleSplitHalf = (id: string) => {
    setChapters((prev) => {
      const next: ChapterItem[] = [];
      for (const ch of prev) {
        if (ch.id !== id) {
          next.push(ch);
          continue;
        }
        const total = ch.endPage - ch.startPage + 1;
        if (total < 2) {
          next.push(ch);
          continue;
        }
        const mid = ch.startPage + Math.floor(total / 2) - 1;
        next.push(
          {
            ...ch,
            id: createChapterId(),
            title: `${ch.title} (1/2)`,
            endPage: mid,
          },
          {
            ...ch,
            id: createChapterId(),
            title: `${ch.title} (2/2)`,
            startPage: mid + 1,
          }
        );
      }
      return next;
    });
  };

  const handleAutoSplitLong = (maxPages: number) => {
    setChapters((prev) => {
      const next: ChapterItem[] = [];
      for (const ch of prev) {
        const count = ch.endPage - ch.startPage + 1;
        if (!ch.selected || count <= maxPages) {
          next.push(ch);
          continue;
        }
        const parts = Math.ceil(count / maxPages);
        const partSize = Math.ceil(count / parts);
        let cursor = ch.startPage;
        for (let i = 0; i < parts && cursor <= ch.endPage; i++) {
          const end = Math.min(ch.endPage, cursor + partSize - 1);
          next.push({
            ...ch,
            id: createChapterId(),
            title: `${ch.title} (${i + 1}/${parts})`,
            startPage: cursor,
            endPage: end,
          });
          cursor = end + 1;
        }
      }
      return next;
    });
  };

  const handleAddChapter = () => {
    if (!pdfMeta) return;
    const last = chapters[chapters.length - 1];
    const startPage = last ? Math.min(pdfMeta.pageCount, last.endPage + 1) : 1;
    const endPage = Math.min(pdfMeta.pageCount, startPage + 19);
    setChapters((prev) => [
      ...prev,
      {
        id: createChapterId(),
        title: t.newChapterDefault,
        startPage,
        endPage,
        source: 'manual',
        selected: true,
      },
    ]);
  };

  const handleDeleteChapter = (id: string) => {
    setChapters((prev) => prev.filter((ch) => ch.id !== id));
  };

  const handleDownloadSingle = async (chapter: ChapterItem, indexNumber: number) => {
    if (!pdfBytesRef.current) return;
    try {
      await downloadSingleChapter(pdfBytesRef.current, chapter, indexNumber);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleExportZip = async () => {
    if (!pdfBytesRef.current || !pdfMeta) return;
    setErrorMsg(null);
    setExportDone(false);

    try {
      await exportChaptersAsZip({
        sourceBytes: pdfBytesRef.current,
        originalFileName: pdfMeta.fileName,
        chapters,
        lang,
        onProgress: setExportProgress,
      });
      setExportDone(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setExportProgress(null);
    }
  };

  const selectedCount = chapters.filter((c) => c.selected).length;
  const hasLongChapters = chapters.some((c) => c.selected && c.endPage - c.startPage + 1 > 35);

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-icon" aria-hidden="true">
              <BookOpen size={20} />
            </span>
            <span>NotebookLM Book Splitter</span>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPromptsOpen(true)}
            >
              <BookOpenCheck size={15} aria-hidden="true" />
              <span>{t.promptsBtn}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings size={15} aria-hidden="true" />
              <span>{t.settingsBtn}</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setLang((prev) => (prev === 'fa' ? 'en' : 'fa'))}
            >
              <Globe size={15} aria-hidden="true" />
              <span>{t.langToggle}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        <section className="hero">
          <span className="privacy-pill">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>{t.privacyBadge}</span>
          </span>
          <h1>{t.appTitle}</h1>
          <p>{t.appSubtitle}</p>
        </section>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          hidden
          onChange={handleFileInputChange}
        />

        {!pdfMeta ? (
          <div
            role="button"
            tabIndex={0}
            className={`dropzone ${isDragging ? 'is-dragging' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <div className="dropzone-icon" aria-hidden="true">
              {isLoadingPdf ? <Loader2 size={28} className="spin" /> : <UploadCloud size={28} />}
            </div>
            <h2>{isLoadingPdf ? t.loadingPdf : t.dropzoneTitle}</h2>
            <p>{t.dropzoneSubtitle}</p>
            {!isLoadingPdf && (
              <span className="btn btn-primary">{t.dropzoneButton}</span>
            )}
            <span className="dropzone-hint">{t.dropzoneHint}</span>
          </div>
        ) : (
          <>
            {/* File Summary & Detection Controls */}
            <section className="card toolbar-section">
              <div className="file-bar">
                <div className="file-meta">
                  <div className="file-icon" aria-hidden="true">
                    <FileText size={22} />
                  </div>
                  <div>
                    <div className="file-name">{pdfMeta.fileName}</div>
                    <div className="file-sub">
                      <span>
                        {pdfMeta.pageCount} {t.pagesUnit} • {formatFileSize(pdfMeta.fileSize)}
                      </span>
                      <span className={`status-chip ${pdfMeta.hasBookmarks ? 'ok' : 'warn'}`}>
                        {pdfMeta.hasBookmarks ? t.bookmarksFound : t.noBookmarksFound}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {t.changeFile}
                </button>
              </div>

              <hr style={{ border: 'none', borderBlockStart: '1px solid var(--border)', margin: '0.2rem 0' }} />

              <p className="section-label">{t.detectionBarTitle}</p>

              <div className="mode-buttons">
                {pdfMeta.hasBookmarks && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={Boolean(aiStatus)}
                    onClick={handleUseBookmarks}
                  >
                    <Layers size={15} aria-hidden="true" />
                    <span>{t.modeBookmarks}</span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-ai btn-sm"
                  disabled={Boolean(aiStatus)}
                  onClick={() => void handleAiDetect('ai-chapters')}
                >
                  {aiStatus ? (
                    <Loader2 size={15} className="spin" aria-hidden="true" />
                  ) : (
                    <Sparkles size={15} aria-hidden="true" />
                  )}
                  <span>{t.modeAiChapters}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-ai btn-sm"
                  disabled={Boolean(aiStatus)}
                  onClick={() => void handleAiDetect('ai-topics')}
                >
                  <Sparkles size={15} aria-hidden="true" />
                  <span>{t.modeAiTopics}</span>
                </button>

                <div className="chunk-inline">
                  <label htmlFor="pages-per-chunk">{t.pagesPerChunkLabel}</label>
                  <input
                    id="pages-per-chunk"
                    type="number"
                    min={5}
                    max={200}
                    value={pagesPerChunk}
                    onChange={(e) => setPagesPerChunk(Math.max(5, Number(e.target.value) || 25))}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={Boolean(aiStatus)}
                    onClick={handleFixedChunks}
                  >
                    {t.applySplitBtn}
                  </button>
                </div>
              </div>

              {!apiKey.trim() && (
                <div className="banner banner-info">
                  <div className="banner-content">
                    <Sparkles size={16} aria-hidden="true" />
                    <span>{t.aiNeedsKeyNotice}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setSettingsOpen(true)}
                  >
                    {t.openSettingsLink}
                  </button>
                </div>
              )}

              {aiStatus && (
                <div className="banner banner-info">
                  <div className="banner-content">
                    <Loader2 size={16} className="spin" aria-hidden="true" />
                    <span>{aiStatus}</span>
                  </div>
                </div>
              )}
            </section>

            {/* Chapters Editor Card */}
            <section className="card">
              <div className="chapters-header">
                <div>
                  <h2 id="chapters-table-heading">{t.chaptersHeading}</h2>
                  <p className="chapters-summary">{t.chaptersSummary(selectedCount, chapters.length)}</p>
                </div>

                <div className="chapters-tools">
                  {hasLongChapters && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleAutoSplitLong(30)}
                    >
                      <Scissors size={14} aria-hidden="true" />
                      <span>{t.autoSplitLongBtn(35)}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setChapters((prev) =>
                        prev.map((c) => ({ ...c, selected: selectedCount < prev.length }))
                      )
                    }
                  >
                    {selectedCount < chapters.length ? t.selectAllBtn : t.deselectAllBtn}
                  </button>

                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddChapter}>
                    <Plus size={14} aria-hidden="true" />
                    <span>{t.addChapterBtn}</span>
                  </button>
                </div>
              </div>

              {selectedCount > 50 && (
                <div className="banner banner-warn" style={{ marginBlockEnd: '0.9rem' }}>
                  <div className="banner-content">
                    <AlertTriangle size={16} aria-hidden="true" />
                    <span>{t.notebooklmLimitWarn}</span>
                  </div>
                </div>
              )}

              <ChapterTable
                chapters={chapters}
                totalPages={pdfMeta.pageCount}
                lang={lang}
                onUpdate={handleUpdateChapter}
                onSplitHalf={handleSplitHalf}
                onDownloadSingle={handleDownloadSingle}
                onDelete={handleDeleteChapter}
              />

              <div className="export-bar">
                {exportProgress && (
                  <>
                    <div className="field-help">
                      {t.exportingProgress(
                        exportProgress.current,
                        exportProgress.total,
                        exportProgress.currentTitle
                      )}
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.round((exportProgress.current / exportProgress.total) * 100)}%`,
                        }}
                      />
                    </div>
                  </>
                )}

                {exportDone && (
                  <div className="banner banner-success">
                    <div className="banner-content">
                      <CheckCircle2 size={18} aria-hidden="true" />
                      <span>{t.exportSuccess}</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPromptsOpen(true)}
                    >
                      {t.promptsBtn}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  disabled={selectedCount === 0 || Boolean(exportProgress) || Boolean(aiStatus)}
                  onClick={() => void handleExportZip()}
                >
                  {exportProgress ? (
                    <Loader2 size={18} className="spin" aria-hidden="true" />
                  ) : (
                    <FileArchive size={18} aria-hidden="true" />
                  )}
                  <span>{t.exportZipBtn(selectedCount)}</span>
                </button>
              </div>
            </section>
          </>
        )}

        {errorMsg && (
          <div className="banner banner-error" role="alert">
            <div className="banner-content">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          </div>
        )}

        {/* Quick NotebookLM Guide */}
        <section className="card">
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>{t.howToUseTitle}</h2>
          <div className="guide-grid">
            {[t.howToStep1, t.howToStep2, t.howToStep3, t.howToStep4].map((step, i) => (
              <div key={i} className="guide-step">
                <span className="step-num">{i + 1}</span>
                <p>{step}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">{t.footerNote}</footer>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        lang={lang}
        apiKey={apiKey}
        model={model}
        theme={theme}
        onSave={handleSaveSettings}
      />

      <PromptsDialog
        open={promptsOpen}
        onClose={() => setPromptsOpen(false)}
        lang={lang}
      />
    </>
  );
}
