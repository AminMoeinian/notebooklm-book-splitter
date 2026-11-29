import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ExternalLink,
  FileArchive,
  FileText,
  HelpCircle,
  Languages,
  Layers,
  Loader2,
  LogIn,
  PlayCircle,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Scissors,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import type {
  AiProvider,
  AiUsageReport,
  ChapterItem,
  CumulativeUsageStats,
  DocumentCitation,
  DocumentFormat,
  ExportFormat,
  ExportProgress,
  Language,
  LibraryFolder,
  NamingFormat,
  PdfMeta,
  ProviderConfigMap,
  ProviderHealth,
  SavedBookEntry,
  ThemePreference,
} from './types';
import { translations } from './i18n';
import {
  createChapterId,
  createFixedPageChunks,
  detectChaptersLocally,
  extractChaptersFromBookmarks,
  extractContextForGemini,
  extractPdfCitation,
  loadPdfDocument,
  type PdfJsDocument,
} from './lib/pdfAnalyzer';
import { parseDocxFile, parseEpubFile, parsePptxFile } from './lib/documentParsers';
import {
  ALL_PROVIDERS,
  AiCancelledError,
  DEFAULT_PROVIDER_CONFIGS,
  detectChaptersWithAutoFallback,
  type GeminiSplitMode,
} from './lib/geminiService';
import {
  buildFilesForDirectSend,
  downloadSingleChapter,
  exportChaptersAsZip,
} from './lib/pdfSplitter';
import { generateSampleBookPdf } from './lib/samplePdf';
import { ChapterTable } from './components/ChapterTable';
import { SettingsDialog } from './components/SettingsDialog';
import { PromptsDialog } from './components/PromptsDialog';
import { LibraryDialog } from './components/LibraryDialog';
import { UsageReportDialog } from './components/UsageReportDialog';
import { CitationDialog } from './components/CitationDialog';
import { DirectSendDialog } from './components/DirectSendDialog';
import { AuthDialog } from './components/AuthDialog';
import { AdminDialog } from './components/AdminDialog';
import { AccountDialog } from './components/AccountDialog';
import { GuideDialog } from './components/GuideDialog';

type ActiveSplitMethod =
  | 'bookmarks'
  | 'local-scan'
  | 'ai-chapters'
  | 'ai-topics'
  | 'fixed'
  | 'saved'
  | 'auto-doc'
  | null;

interface CachedSplitResult {
  key: string;
  method: Exclude<ActiveSplitMethod, null>;
  label: string;
  chapters: ChapterItem[];
  provider?: AiProvider;
  model?: string;
  usage?: AiUsageReport;
  savedAt: number;
}
import {
  deleteCloudBook,
  deleteCloudFolder,
  loadCloudAiSettings,
  loadCloudLibrary,
  saveCloudAiSettings,
  saveCloudBook,
  saveCloudFolder,
  signOutUser,
  subscribeAuth,
  syncUserProfileOnLogin,
  updateCloudUserCounts,
  type UserProfileRecord,
} from './lib/firebase';

const STORAGE_LANG = 'nlm_splitter_lang';
const STORAGE_PROVIDER = 'nlm_splitter_ai_provider';
const STORAGE_CONFIGS = 'nlm_splitter_provider_configs';
const STORAGE_LEGACY_KEY = 'nlm_splitter_gemini_key';
const STORAGE_SCHEME = 'color-scheme';
const STORAGE_USAGE = 'nlm_splitter_usage_stats';
const STORAGE_FOLDERS = 'nlm_splitter_folders';
const STORAGE_LIBRARY = 'nlm_splitter_saved_books';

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

  const [providerConfigs, setProviderConfigs] = useState<ProviderConfigMap>(() => {
    const base: ProviderConfigMap = {
      groq: { ...DEFAULT_PROVIDER_CONFIGS.groq },
      cerebras: { ...DEFAULT_PROVIDER_CONFIGS.cerebras },
      gemini: { ...DEFAULT_PROVIDER_CONFIGS.gemini },
      openrouter: { ...DEFAULT_PROVIDER_CONFIGS.openrouter },
      mistral: { ...DEFAULT_PROVIDER_CONFIGS.mistral },
      custom: { ...DEFAULT_PROVIDER_CONFIGS.custom },
    };
    try {
      const raw = localStorage.getItem(STORAGE_CONFIGS);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ProviderConfigMap>;
        for (const p of ALL_PROVIDERS) {
          if (parsed[p]) {
            base[p] = {
              ...base[p],
              ...parsed[p],
            };
          }
        }
        // Clean up old placeholder custom endpoint if user never provided a key
        if (base.custom.baseUrl === 'http://localhost:8000/v1' && !base.custom.apiKey.trim()) {
          base.custom.baseUrl = '';
          base.custom.model = '';
        }
        // Migrate deprecated or slow default models to verified fast production models
        if (
          base.gemini.model === 'gemini-3.8-flash' ||
          base.gemini.model === 'gemini-3.8-flash-lite' ||
          base.gemini.model === 'gemini-2.5-flash'
        ) {
          base.gemini.model = 'gemini-3.5-flash-lite';
        }
        if (
          base.groq.model === 'llama-3.1-8b-instant' ||
          base.groq.model === 'llama-3.3-70b-versatile' ||
          base.groq.model === 'qwen/qwen3-32b'
        ) {
          base.groq.model = 'openai/gpt-oss-20b';
        }
      } else {
        // Migrate legacy single Gemini key if present
        const legacyKey = localStorage.getItem(STORAGE_LEGACY_KEY);
        if (legacyKey) {
          base.gemini.apiKey = legacyKey;
        }
      }
    } catch {
      // Ignore
    }
    return base;
  });

  const [primaryProvider, setPrimaryProvider] = useState<AiProvider>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROVIDER) as AiProvider | null;
      if (saved && ALL_PROVIDERS.includes(saved)) return saved;
    } catch {
      // Ignore
    }
    return 'groq';
  });

  const [healthMap, setHealthMap] = useState<Partial<Record<AiProvider, ProviderHealth>>>({});

  const [theme, setTheme] = useState<ThemePreference>(readStoredTheme);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [usageOpen, setUsageOpen] = useState(false);
  const [citationOpen, setCitationOpen] = useState(false);
  const [directSendOpen, setDirectSendOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeSplitMethod, setActiveSplitMethod] = useState<ActiveSplitMethod>(null);
  const [splitCache, setSplitCache] = useState<Record<string, CachedSplitResult>>({});
  const [activeCacheKey, setActiveCacheKey] = useState<string | null>(null);
  const [autoFailover, setAutoFailover] = useState(true);
  const aiAbortRef = useRef<AbortController | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileRecord | null>(null);
  const [extensionConnected, setExtensionConnected] = useState(false);

  const [lastUsageReport, setLastUsageReport] = useState<AiUsageReport | null>(null);
  const [cumulativeUsage, setCumulativeUsage] = useState<CumulativeUsageStats>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_USAGE);
      if (raw) return JSON.parse(raw) as CumulativeUsageStats;
    } catch {
      // Ignore
    }
    return { totalRequests: 0, totalInputTokens: 0, totalOutputTokens: 0 };
  });

  const [folders, setFolders] = useState<LibraryFolder[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_FOLDERS);
      if (raw) {
        const parsed = JSON.parse(raw) as LibraryFolder[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return [
      { id: 'folder-courses', name: 'تدریس و دانشگاه / Courses' },
      { id: 'folder-research', name: 'پژوهش و پایان‌نامه / Research' },
      { id: 'folder-free', name: 'مطالعه آزاد / Free Study' },
    ];
  });

  const [savedBooks, setSavedBooks] = useState<SavedBookEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_LIBRARY);
      if (raw) return JSON.parse(raw) as SavedBookEntry[];
    } catch {
      // Ignore
    }
    return [];
  });

  const [saveFolderId, setSaveFolderId] = useState<string>('folder-courses');
  const [savedNotice, setSavedNotice] = useState(false);
  const [processingStage, setProcessingStage] = useState<1 | 2 | 3>(1);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [pdfMeta, setPdfMeta] = useState<PdfMeta | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [pagesPerChunk, setPagesPerChunk] = useState(25);
  const [pageOffset, setPageOffset] = useState(0);
  const [namingFormat, setNamingFormat] = useState<NamingFormat>('num-title');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');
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

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_LANG, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  useEffect(() => {
    const unsub = subscribeAuth((user) => {
      if (!user) {
        setUserProfile(null);
        return;
      }
      void (async () => {
        try {
          const profile = await syncUserProfileOnLogin(user);
          setUserProfile(profile);
          const [cloud, cloudAi] = await Promise.all([
            loadCloudLibrary(user.uid),
            loadCloudAiSettings(user.uid),
          ]);
          if (cloud.folders.length > 0) {
            setFolders(cloud.folders);
          }
          if (cloud.books.length > 0) {
            setSavedBooks(cloud.books);
          }
          if (cloudAi) {
            setPrimaryProvider(cloudAi.primaryProvider);
            setProviderConfigs((prev) => {
              const merged = { ...prev };
              for (const p of ALL_PROVIDERS) {
                if (cloudAi.configs[p]) {
                  merged[p] = { ...merged[p], ...cloudAi.configs[p] };
                }
              }
              try {
                localStorage.setItem(STORAGE_PROVIDER, cloudAi.primaryProvider);
                localStorage.setItem(STORAGE_CONFIGS, JSON.stringify(merged));
              } catch {
                // Ignore
              }
              return merged;
            });
          }
        } catch {
          // Ignore transient offline sync errors; local mode keeps working seamlessly
        }
      })();
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.notebookAssistantExt) {
      setExtensionConnected(true);
    }
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window) return;
      if (event.data?.type === 'NA_EXT_PONG') {
        setExtensionConnected(true);
      }
      if (event.data?.type === 'NA_EXT_SEND_RESULT') {
        if (event.data.ok) {
          setExportDone(true);
        } else if (event.data.error) {
          setErrorMsg(String(event.data.error));
        }
      }
    };
    window.addEventListener('message', onMessage);
    window.postMessage({ type: 'NA_WEB_PING' }, '*');
    return () => window.removeEventListener('message', onMessage);
  }, []);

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

  useEffect(() => {
    if (!aiStatus) {
      setElapsedSeconds(0);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedSeconds((Date.now() - start) / 1000);
    }, 200);
    return () => clearInterval(timer);
  }, [aiStatus]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FOLDERS, JSON.stringify(folders));
    } catch {
      // Ignore
    }
  }, [folders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIBRARY, JSON.stringify(savedBooks));
    } catch {
      // Ignore
    }
  }, [savedBooks]);

  const handleCreateFolder = (name: string) => {
    const next: LibraryFolder = { id: `folder-${Date.now()}`, name };
    setFolders((prev) => {
      const updated = [...prev, next];
      if (userProfile) {
        void saveCloudFolder(userProfile.uid, next);
        void updateCloudUserCounts(userProfile.uid, updated.length, savedBooks.length);
      }
      return updated;
    });
    setSaveFolderId(next.id);
  };

  const handleDeleteFolder = (id: string) => {
    setFolders((prev) => {
      const remaining = prev.filter((f) => f.id !== id);
      if (remaining.length === 0) return prev;
      if (saveFolderId === id) setSaveFolderId(remaining[0].id);
      if (userProfile) {
        void deleteCloudFolder(userProfile.uid, id);
        void updateCloudUserCounts(userProfile.uid, remaining.length, savedBooks.length);
      }
      return remaining;
    });
  };

  const handleSaveToLibrary = () => {
    if (!pdfMeta || chapters.length === 0) return;
    const entry: SavedBookEntry = {
      id: `book-${Date.now()}`,
      fileName: pdfMeta.fileName,
      pageCount: pdfMeta.pageCount,
      folderId: folders.some((f) => f.id === saveFolderId) ? saveFolderId : folders[0].id,
      chapters: chapters.map((c) => ({ ...c })),
      savedAt: Date.now(),
    };
    setSavedBooks((prev) => {
      const updated = [entry, ...prev.filter((b) => b.fileName !== entry.fileName)];
      if (userProfile) {
        void saveCloudBook(userProfile.uid, entry);
        void updateCloudUserCounts(userProfile.uid, folders.length, updated.length);
      }
      return updated;
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleApplySavedChapters = (entry: SavedBookEntry) => {
    const restored = entry.chapters.map((c) => ({ ...c, id: createChapterId() }));
    if (!pdfMeta && restored.some((c) => Boolean(c.markdownContent))) {
      pdfBytesRef.current = null;
      pdfDocRef.current = null;
      bookmarksRef.current = [];
      setPdfMeta({
        fileName: entry.fileName,
        fileSize: 0,
        pageCount: entry.pageCount,
        format: 'epub',
        unitLabel: 'section',
        hasBookmarks: false,
        citation: {
          title: entry.fileName.replace(/\.[^.]+$/, ''),
          author: '',
          year: '',
          publisher: '',
        },
      });
      setExportFormat('markdown');
    }
    setChapters(restored);
    setActiveSplitMethod('saved');
  };

  const handleDeleteSavedBook = (id: string) => {
    setSavedBooks((prev) => {
      const updated = prev.filter((b) => b.id !== id);
      if (userProfile) {
        void deleteCloudBook(userProfile.uid, id);
        void updateCloudUserCounts(userProfile.uid, folders.length, updated.length);
      }
      return updated;
    });
  };

  const handleResetUsageStats = () => {
    const empty: CumulativeUsageStats = { totalRequests: 0, totalInputTokens: 0, totalOutputTokens: 0 };
    setCumulativeUsage(empty);
    setLastUsageReport(null);
    try {
      localStorage.setItem(STORAGE_USAGE, JSON.stringify(empty));
    } catch {
      // Ignore
    }
  };

  const handleSaveSettings = useCallback(
    (next: {
      primaryProvider: AiProvider;
      configs: ProviderConfigMap;
      theme: ThemePreference;
    }) => {
      setPrimaryProvider(next.primaryProvider);
      setProviderConfigs(next.configs);
      setTheme(next.theme);
      applyColorScheme(next.theme);
      try {
        localStorage.setItem(STORAGE_PROVIDER, next.primaryProvider);
        localStorage.setItem(STORAGE_CONFIGS, JSON.stringify(next.configs));
      } catch {
        // Ignore
      }
      if (userProfile) {
        void saveCloudAiSettings(userProfile.uid, next.primaryProvider, next.configs);
      }
    },
    [userProfile]
  );

  const handleFile = useCallback(
    async (file: File, presetChapters?: ChapterItem[]) => {
      aiAbortRef.current?.abort();
      aiAbortRef.current = null;
      setAiStatus(null);
      setErrorMsg(null);
      setExportDone(false);
      setSplitCache({});
      setActiveCacheKey(null);
      setIsLoadingPdf(true);

      const lower = file.name.toLowerCase();
      const format: DocumentFormat = lower.endsWith('.epub')
        ? 'epub'
        : lower.endsWith('.docx')
          ? 'docx'
          : lower.endsWith('.pptx')
            ? 'pptx'
            : 'pdf';

      try {
        if (format !== 'pdf') {
          pdfBytesRef.current = null;
          pdfDocRef.current = null;

          const parsed =
            format === 'epub'
              ? await parseEpubFile(file, lang)
              : format === 'docx'
                ? await parseDocxFile(file, lang)
                : await parsePptxFile(file, lang);

          bookmarksRef.current = parsed.chapters;
          setExportFormat('markdown');
          setPdfMeta({
            fileName: file.name,
            fileSize: file.size,
            pageCount: parsed.pageCount,
            unitLabel: parsed.unitLabel,
            format,
            hasBookmarks: true,
            citation: parsed.citation,
          });
          setChapters(parsed.chapters);
          setActiveSplitMethod('auto-doc');
          setSplitCache({
            'auto-doc': {
              key: 'auto-doc',
              method: 'auto-doc',
              label: lang === 'fa' ? 'ساختار داخلی فایل' : 'Document Structure',
              chapters: parsed.chapters.map((c) => ({ ...c })),
              savedAt: Date.now(),
            },
          });
          setActiveCacheKey('auto-doc');
          return;
        }

        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const doc = await loadPdfDocument(bytes);
        const citation = await extractPdfCitation(doc, file.name);

        pdfBytesRef.current = bytes;
        pdfDocRef.current = doc;

        const bookmarkChapters = presetChapters ?? (await extractChaptersFromBookmarks(doc, lang));
        bookmarksRef.current = bookmarkChapters;

        const hasBookmarks = bookmarkChapters.length > 0;
        setPdfMeta({
          fileName: file.name,
          fileSize: file.size,
          pageCount: doc.numPages,
          unitLabel: 'page',
          format: 'pdf',
          hasBookmarks,
          citation,
        });

        if (hasBookmarks) {
          setChapters(bookmarkChapters);
          setActiveSplitMethod('bookmarks');
          setSplitCache({
            bookmarks: {
              key: 'bookmarks',
              method: 'bookmarks',
              label: lang === 'fa' ? 'فهرست داخلی PDF' : 'PDF Bookmarks',
              chapters: bookmarkChapters.map((c) => ({ ...c })),
              savedAt: Date.now(),
            },
          });
          setActiveCacheKey('bookmarks');
        } else {
          const fixed = createFixedPageChunks(doc.numPages, pagesPerChunk, lang);
          setChapters(fixed);
          setActiveSplitMethod('fixed');
          setSplitCache({
            fixed: {
              key: 'fixed',
              method: 'fixed',
              label: lang === 'fa' ? `صفحه‌ای (${pagesPerChunk})` : `Fixed (${pagesPerChunk}p)`,
              chapters: fixed.map((c) => ({ ...c })),
              savedAt: Date.now(),
            },
          });
          setActiveCacheKey('fixed');
        }
      } catch {
        setErrorMsg(t.invalidPdfError);
        setPdfMeta(null);
        setChapters([]);
        setActiveSplitMethod(null);
        setSplitCache({});
        setActiveCacheKey(null);
      } finally {
        setIsLoadingPdf(false);
      }
    },
    [lang, pagesPerChunk, t.invalidPdfError]
  );

  const handleTrySampleBook = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLoadingPdf(true);
    try {
      const sampleFile = await generateSampleBookPdf();
      const preset: ChapterItem[] = [
        { id: createChapterId(), title: t.frontMatterTitle, startPage: 1, endPage: 2, source: 'bookmark', selected: false },
        { id: createChapterId(), title: 'Chapter 1: Foundations of Research Design', startPage: 3, endPage: 20, source: 'bookmark', selected: true },
        { id: createChapterId(), title: 'Chapter 2: Literature Review & Critical Synthesis', startPage: 21, endPage: 44, source: 'bookmark', selected: true },
        { id: createChapterId(), title: 'Chapter 3: Quantitative & Qualitative Methods', startPage: 45, endPage: 90, source: 'bookmark', selected: true },
        { id: createChapterId(), title: 'Chapter 4: Data Analysis and Interpretation', startPage: 91, endPage: 112, source: 'bookmark', selected: true },
        { id: createChapterId(), title: 'Chapter 5: Academic Writing & Publishing', startPage: 113, endPage: 128, source: 'bookmark', selected: true },
      ];
      await handleFile(sampleFile, preset);
    } finally {
      setIsLoadingPdf(false);
    }
  };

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
    if (file && /\.(pdf|epub|docx|pptx)$/i.test(file.name)) {
      void handleFile(file);
    }
  };

  const handleApplyCachedResult = (entry: CachedSplitResult) => {
    setErrorMsg(null);
    setExportDone(false);
    setChapters(entry.chapters.map((c) => ({ ...c, id: createChapterId() })));
    setActiveSplitMethod(entry.method);
    setActiveCacheKey(entry.key);
    if (entry.usage) {
      setLastUsageReport(entry.usage);
    }
  };

  const handleCancelAi = () => {
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setAiStatus(null);
  };

  const handleUseBookmarks = () => {
    if (bookmarksRef.current.length > 0) {
      setErrorMsg(null);
      const next = bookmarksRef.current.map((c) => ({ ...c, id: createChapterId() }));
      setChapters(next);
      setActiveSplitMethod('bookmarks');
      setSplitCache((prev) => ({
        ...prev,
        bookmarks: {
          key: 'bookmarks',
          method: 'bookmarks',
          label: lang === 'fa' ? 'فهرست داخلی PDF' : 'PDF Bookmarks',
          chapters: next.map((c) => ({ ...c })),
          savedAt: Date.now(),
        },
      }));
      setActiveCacheKey('bookmarks');
    }
  };

  const handleFixedChunks = () => {
    if (!pdfMeta) return;
    setErrorMsg(null);
    const next = createFixedPageChunks(pdfMeta.pageCount, pagesPerChunk, lang);
    const key = `fixed:${pagesPerChunk}`;
    setChapters(next);
    setActiveSplitMethod('fixed');
    setSplitCache((prev) => ({
      ...prev,
      [key]: {
        key,
        method: 'fixed',
        label: lang === 'fa' ? `صفحه‌ای (${pagesPerChunk})` : `Fixed (${pagesPerChunk}p)`,
        chapters: next.map((c) => ({ ...c })),
        savedAt: Date.now(),
      },
    }));
    setActiveCacheKey(key);
  };

  const handleLocalScan = async (forceRefresh = false) => {
    if (!pdfDocRef.current || !pdfMeta) return;
    if (!forceRefresh && splitCache['local-scan']) {
      handleApplyCachedResult(splitCache['local-scan']);
      return;
    }
    setErrorMsg(null);
    setExportDone(false);
    setAiStatus(
      lang === 'fa'
        ? 'در حال اسکن رایگان و محلی تیترهای فصل (بدون نیاز به API)...'
        : 'Scanning pages locally for chapter headings (free, no API key)...'
    );
    try {
      const detected = await detectChaptersLocally(pdfDocRef.current, lang);
      if (detected.length > 0) {
        setChapters(detected);
        setActiveSplitMethod('local-scan');
        setSplitCache((prev) => ({
          ...prev,
          'local-scan': {
            key: 'local-scan',
            method: 'local-scan',
            label: lang === 'fa' ? 'اسکن محلی (رایگان)' : 'Local Scan',
            chapters: detected.map((c) => ({ ...c })),
            savedAt: Date.now(),
          },
        }));
        setActiveCacheKey('local-scan');
      } else {
        setErrorMsg(
          lang === 'fa'
            ? 'الگوی تیتر فصل استاندارد در متن پیدا نشد (ممکن است کتاب اسکن‌شده باشد). از هوش مصنوعی یا تقسیم صفحه‌ای استفاده کنید.'
            : 'No standard chapter headings found in page text (the PDF may be scanned). Try AI detection or fixed page chunks.'
        );
      }
    } finally {
      setAiStatus(null);
    }
  };

  const configuredProvidersList = ALL_PROVIDERS.filter((p) => {
    const c = providerConfigs[p];
    if (p === 'custom') return Boolean(c.baseUrl?.trim() && c.model.trim());
    return Boolean(c.apiKey.trim());
  });
  const configuredProvidersCount = configuredProvidersList.length;

  const handleSelectPrimaryProvider = (nextProvider: AiProvider) => {
    setPrimaryProvider(nextProvider);
    try {
      localStorage.setItem(STORAGE_PROVIDER, nextProvider);
    } catch {
      // Ignore
    }
  };

  const handleAiDetect = async (mode: GeminiSplitMode, forceRefresh = false) => {
    if (!pdfDocRef.current || !pdfMeta) return;
    if (configuredProvidersCount === 0) {
      setSettingsOpen(true);
      return;
    }

    const requestedModel = providerConfigs[primaryProvider].model;
    const requestedKey = `${mode}:${primaryProvider}:${requestedModel}`;
    if (!forceRefresh && splitCache[requestedKey]) {
      handleApplyCachedResult(splitCache[requestedKey]);
      return;
    }

    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;

    setErrorMsg(null);
    setExportDone(false);
    setProcessingStage(1);
    setAiStatus(
      lang === 'fa'
        ? 'مرحله ۱ از ۳: در حال استخراج فهرست و ساختار صفحات کتاب...'
        : 'Step 1 of 3: Extracting Table of Contents & page structure...'
    );

    try {
      const ctx = await extractContextForGemini(pdfDocRef.current);
      if (controller.signal.aborted) {
        throw new AiCancelledError();
      }
      setProcessingStage(2);

      const textKb = Math.max(
        1,
        Math.round((ctx.tocText.slice(0, 6500).length + ctx.pageHeadingsSample.slice(0, 3500).length) / 1024)
      );
      const imageKb = Math.round(
        ctx.tocImagesBase64.reduce((sum, img) => sum + img.base64.length * 0.75, 0) / 1024
      );

      const result = await detectChaptersWithAutoFallback({
        primaryProvider,
        configs: providerConfigs,
        healthMap,
        mode,
        context: ctx,
        signal: controller.signal,
        disableFallback: !autoFailover,
        onAttempt: (attemptProvider, attemptModel, idx, total) => {
          const payloadTag =
            ctx.isLikelyScanned && attemptProvider === 'gemini'
              ? lang === 'fa'
                ? `${ctx.tocImagesBase64.length} تصویر (${imageKb} KB)`
                : `${ctx.tocImagesBase64.length} images (${imageKb} KB)`
              : `${textKb} KB`;
          setAiStatus(
            lang === 'fa'
              ? `مرحله ۲ از ۳: تلاش ${idx} از ${total} با ${attemptProvider.toUpperCase()} (${attemptModel}) • ارسال ${payloadTag}...`
              : `Step 2 of 3: Attempt ${idx}/${total} via ${attemptProvider.toUpperCase()} (${attemptModel}) • ${payloadTag}...`
          );
        },
      });

      setProcessingStage(3);
      setChapters(result.chapters);
      setActiveSplitMethod(mode);
      setLastUsageReport(result.usage);

      const actualKey = `${mode}:${result.usage.provider}:${result.usage.model}`;
      const shortModel = result.usage.model.split('/').pop() || result.usage.model;
      const modeShort =
        mode === 'ai-chapters'
          ? lang === 'fa'
            ? 'AI فصل'
            : 'AI Chapters'
          : lang === 'fa'
            ? 'AI موضوعی'
            : 'AI Topics';
      const entry: CachedSplitResult = {
        key: actualKey,
        method: mode,
        label: `${modeShort} • ${result.usage.provider.toUpperCase()} (${shortModel})`,
        chapters: result.chapters.map((c) => ({ ...c })),
        provider: result.usage.provider,
        model: result.usage.model,
        usage: result.usage,
        savedAt: Date.now(),
      };
      setSplitCache((prev) => ({ ...prev, [actualKey]: entry }));
      setActiveCacheKey(actualKey);

      setCumulativeUsage((prev) => {
        const next: CumulativeUsageStats = {
          totalRequests: prev.totalRequests + 1,
          totalInputTokens: prev.totalInputTokens + result.usage.inputTokens,
          totalOutputTokens: prev.totalOutputTokens + result.usage.outputTokens,
        };
        try {
          localStorage.setItem(STORAGE_USAGE, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
      setUsageOpen(true);
    } catch (err) {
      if (err instanceof AiCancelledError || controller.signal.aborted) {
        return;
      }
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(`${t.aiErrorPrefix}${msg}`);
    } finally {
      if (aiAbortRef.current === controller) {
        aiAbortRef.current = null;
      }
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

  const handleMergeNext = (id: string) => {
    setChapters((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      if (idx === -1 || idx >= prev.length - 1) return prev;
      const current = prev[idx];
      const nextItem = prev[idx + 1];
      const merged: ChapterItem = {
        ...current,
        title: `${current.title} + ${nextItem.title}`,
        startPage: Math.min(current.startPage, nextItem.startPage),
        endPage: Math.max(current.endPage, nextItem.endPage),
        selected: current.selected || nextItem.selected,
      };
      return [...prev.slice(0, idx), merged, ...prev.slice(idx + 2)];
    });
  };

  const handleApplyPageOffset = () => {
    if (!pdfMeta || pageOffset === 0) return;
    setChapters((prev) =>
      prev.map((ch) => {
        const nextStart = Math.max(1, Math.min(pdfMeta.pageCount, ch.startPage + pageOffset));
        const nextEnd = Math.max(nextStart, Math.min(pdfMeta.pageCount, ch.endPage + pageOffset));
        return { ...ch, startPage: nextStart, endPage: nextEnd };
      })
    );
    setPageOffset(0);
  };

  const handleDownloadSingle = async (chapter: ChapterItem, indexNumber: number) => {
    if (!pdfMeta) return;
    try {
      await downloadSingleChapter({
        sourceBytes: pdfBytesRef.current,
        pdfDoc: pdfDocRef.current,
        chapter,
        indexNumber,
        originalFileName: pdfMeta.fileName,
        namingFormat,
        exportFormat,
        lang,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleExportZip = async () => {
    if (!pdfMeta) return;
    setErrorMsg(null);
    setExportDone(false);

    try {
      await exportChaptersAsZip({
        sourceBytes: pdfBytesRef.current,
        pdfDoc: pdfDocRef.current,
        originalFileName: pdfMeta.fileName,
        citation: pdfMeta.citation,
        chapters,
        namingFormat,
        exportFormat,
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

  const handleDirectSendToNotebookLM = async () => {
    if (!pdfMeta) return;
    if (!extensionConnected) {
      setDirectSendOpen(true);
      return;
    }
    setErrorMsg(null);
    setExportDone(false);
    try {
      const files = await buildFilesForDirectSend({
        sourceBytes: pdfBytesRef.current,
        pdfDoc: pdfDocRef.current,
        originalFileName: pdfMeta.fileName,
        citation: pdfMeta.citation,
        chapters,
        namingFormat,
        exportFormat,
        lang,
        onProgress: setExportProgress,
      });
      if (files.length === 0) return;
      window.postMessage(
        {
          type: 'NA_WEB_SEND_FILES',
          bookTitle: pdfMeta.citation.title || pdfMeta.fileName,
          files,
        },
        '*'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setExportProgress(null);
    }
  };

  const handleUpdateCitation = (next: DocumentCitation) => {
    setPdfMeta((prev) => (prev ? { ...prev, citation: next } : prev));
  };

  const selectedChapters = chapters.filter((c) => c.selected);
  const selectedCount = selectedChapters.length;
  const hasLongChapters = selectedChapters.some((c) => c.endPage - c.startPage + 1 > 35);
  const currentStep = !pdfMeta ? 1 : exportDone ? 3 : 2;
  const mapTones = ['tone-navy', 'tone-teal', 'tone-sky'] as const;

  const activeCachedEntry = activeCacheKey ? splitCache[activeCacheKey] : undefined;
  const activeAiProvider = activeCachedEntry?.provider;

  const activeMethodLabel = (() => {
    switch (activeSplitMethod) {
      case 'bookmarks':
        return lang === 'fa' ? 'فهرست داخلی PDF' : 'PDF Bookmarks';
      case 'local-scan':
        return lang === 'fa' ? 'اسکن هوشمند محلی (رایگان)' : 'Free Local Scan';
      case 'ai-chapters':
        return activeAiProvider
          ? lang === 'fa'
            ? `تشخیص فصل AI (${activeAiProvider.toUpperCase()})`
            : `AI Chapters (${activeAiProvider.toUpperCase()})`
          : lang === 'fa'
            ? 'تشخیص فصل با هوش مصنوعی'
            : 'AI Chapter Detection';
      case 'ai-topics':
        return activeAiProvider
          ? lang === 'fa'
            ? `دسته‌بندی موضوعی AI (${activeAiProvider.toUpperCase()})`
            : `AI Topics (${activeAiProvider.toUpperCase()})`
          : lang === 'fa'
            ? 'دسته‌بندی موضوعی با هوش مصنوعی'
            : 'AI Topic Grouping';
      case 'fixed':
        return lang === 'fa' ? `تقسیم صفحه‌ای (هر ${pagesPerChunk} صفحه)` : `Fixed Chunks (${pagesPerChunk} pages)`;
      case 'saved':
        return lang === 'fa' ? 'بارگذاری‌شده از کتابخانه' : 'Loaded from Library';
      case 'auto-doc':
        return lang === 'fa' ? 'ساختار داخلی فایل' : 'Document Structure';
      default:
        return null;
    }
  })();

  return (
    <>
      <header className="site-header">
        <div className="header-accent-bar" />
        <div className="header-inner">
          <div className="brand">
            <span className="brand-icon" aria-hidden="true">
              <BookOpen size={20} />
            </span>
            <div>
              <span>Notebook Assistant</span>
              <span className="brand-sub">
                {lang === 'fa' ? 'دستیار هوشمند مطالعه و پژوهش' : 'Smart Research Companion'}
              </span>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setGuideOpen(true)}
            >
              <HelpCircle size={15} aria-hidden="true" />
              <span>{lang === 'fa' ? 'راهنما' : 'Guide'}</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setLibraryOpen(true)}
            >
              <BookMarked size={15} aria-hidden="true" />
              <span>
                {lang === 'fa' ? 'کتابخانه' : 'Library'}
                {savedBooks.length > 0 ? ` (${savedBooks.length})` : ''}
              </span>
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setPromptsOpen(true)}
            >
              <BookOpenCheck size={15} aria-hidden="true" />
              <span>{lang === 'fa' ? 'پرامپت‌ها' : 'Prompts'}</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings size={15} aria-hidden="true" />
              <span>{lang === 'fa' ? 'تنظیمات AI' : 'AI Settings'}</span>
            </button>

            {userProfile ? (
              <button
                type="button"
                className="user-avatar-pill"
                aria-label={lang === 'fa' ? 'حساب کاربری' : 'Account'}
                onClick={() => setAccountOpen(true)}
              >
                <span className="user-avatar-circle" aria-hidden="true">
                  {(userProfile.displayName || userProfile.email || 'U').slice(0, 1).toUpperCase()}
                </span>
                <span className="user-avatar-name">{userProfile.displayName.split(' ')[0]}</span>
                {userProfile.role === 'admin' && (
                  <Shield size={13} style={{ color: 'var(--wj-teal)' }} aria-hidden="true" />
                )}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setAuthOpen(true)}
              >
                <LogIn size={14} aria-hidden="true" />
                <span>{lang === 'fa' ? 'ورود / ثبت‌نام' : 'Sign In'}</span>
              </button>
            )}

            <button
              type="button"
              className="lang-pill-btn"
              aria-label={lang === 'fa' ? 'Switch language to English' : 'تغییر زبان به فارسی'}
              onClick={() => setLang((prev) => (prev === 'fa' ? 'en' : 'fa'))}
            >
              <Languages size={14} aria-hidden="true" />
              <span className={`lang-code ${lang === 'fa' ? 'is-active' : ''}`}>فا</span>
              <span className="lang-sep">/</span>
              <span className={`lang-code ${lang === 'en' ? 'is-active' : ''}`}>EN</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        <section className="hero-banner">
          <span className="privacy-pill">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>{t.privacyBadge}</span>
          </span>
          <h1>{t.appTitle}</h1>
          <p>{t.appSubtitle}</p>
          <div className="format-badges" aria-label="Supported formats">
            <span className="fmt-chip fmt-navy">PDF</span>
            <span className="fmt-chip fmt-teal">EPUB</span>
            <span className="fmt-chip fmt-indigo">Word (.docx)</span>
            <span className="fmt-chip fmt-amber">PowerPoint (.pptx)</span>
            <span className="fmt-chip fmt-emerald">Markdown + Knowledge Map</span>
          </div>
        </section>

        {/* Visual 3-Step Flow */}
        <nav className="stepper" aria-label="Progress">
          {[
            { num: 1, label: t.step1Label },
            { num: 2, label: t.step2Label },
            { num: 3, label: t.step3Label },
          ].map(({ num, label }) => {
            const isDone = currentStep > num || (num === 3 && exportDone);
            const isActive = currentStep === num && !isDone;
            return (
              <div
                key={num}
                className={`step-item ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
              >
                <span className="step-badge" aria-hidden="true">
                  {isDone ? <Check size={15} /> : num}
                </span>
                <span>{label}</span>
              </div>
            );
          })}
        </nav>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.epub,.docx,.pptx,application/pdf,application/epub+zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          hidden
          onChange={handleFileInputChange}
        />

        {!pdfMeta ? (
          <div className="dropzone-wrap">
            <div
              className={`dropzone ${isDragging ? 'is-dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <div className="dropzone-icon" aria-hidden="true">
                {isLoadingPdf ? <Loader2 size={30} className="spin" /> : <UploadCloud size={30} />}
              </div>
              <h2>{isLoadingPdf ? t.loadingPdf : t.dropzoneTitle}</h2>
              <p>{t.dropzoneSubtitle}</p>

              {!isLoadingPdf && (
                <div className="dropzone-actions" style={{ flexDirection: 'column', gap: '0.55rem' }}>
                  <button
                    type="button"
                    className="btn btn-teal btn-lg"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {t.dropzoneButton}
                  </button>
                  <button
                    type="button"
                    className="sample-text-link"
                    onClick={(e) => void handleTrySampleBook(e)}
                  >
                    <PlayCircle size={13} aria-hidden="true" />
                    <span>{t.trySampleBtn}</span>
                  </button>
                </div>
              )}

              <span className="dropzone-hint">{t.dropzoneHint}</span>
            </div>
          </div>
        ) : (
          <>
            {/* File Summary & Detection Method Cards */}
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

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setCitationOpen(true)}
                  >
                    <Quote size={14} aria-hidden="true" />
                    <span>{lang === 'fa' ? 'استناد علمی (APA / BibTeX)' : 'Citation (APA / BibTeX)'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {t.changeFile}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      aiAbortRef.current?.abort();
                      aiAbortRef.current = null;
                      setAiStatus(null);
                      pdfBytesRef.current = null;
                      pdfDocRef.current = null;
                      bookmarksRef.current = [];
                      setPdfMeta(null);
                      setChapters([]);
                      setActiveSplitMethod(null);
                      setSplitCache({});
                      setActiveCacheKey(null);
                      setExportDone(false);
                      setErrorMsg(null);
                    }}
                  >
                    {lang === 'fa' ? 'بستن فایل' : 'Close File'}
                  </button>
                </div>
              </div>

              <hr style={{ border: 'none', borderBlockStart: '1px solid var(--border)', margin: '0.1rem 0' }} />

              <p className="section-label">{t.detectionBarTitle}</p>

              {configuredProvidersList.length > 0 && (
                <div className="active-provider-bar">
                  <div className="active-provider-pills">
                    <span className="field-label" style={{ fontSize: '0.84rem' }}>
                      {lang === 'fa' ? 'سرویس هوش مصنوعی فعال:' : 'Active AI Provider:'}
                    </span>
                    {configuredProvidersList.map((p) => {
                      const isActive = primaryProvider === p;
                      const mName = providerConfigs[p].model;
                      const shortModel = mName.split('/').pop() || mName;
                      return (
                        <button
                          key={p}
                          type="button"
                          className={`active-provider-pill ${isActive ? 'is-active' : ''}`}
                          onClick={() => handleSelectPrimaryProvider(p)}
                        >
                          <span>{p.toUpperCase()}</span>
                          <span className="active-provider-model" dir="ltr">
                            ({shortModel})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
                      disabled={Boolean(aiStatus)}
                      onClick={() =>
                        void handleAiDetect(
                          activeSplitMethod === 'ai-topics' ? 'ai-topics' : 'ai-chapters'
                        )
                      }
                    >
                      <PlayCircle size={14} aria-hidden="true" />
                      <span>
                        {lang === 'fa'
                          ? `شروع پردازش با ${primaryProvider.toUpperCase()}`
                          : `Run with ${primaryProvider.toUpperCase()}`}
                      </span>
                    </button>
                    {configuredProvidersCount >= 2 && (
                      <button
                        type="button"
                        className={`btn btn-sm ${autoFailover ? 'btn-secondary' : 'btn-ghost'}`}
                        aria-pressed={autoFailover}
                        title={
                          lang === 'fa'
                            ? autoFailover
                              ? 'در صورت خطای این سرویس، خودکار به سرویس بعدی می‌رود (برای مقایسه دقیق مدل‌ها خاموشش کنید)'
                              : 'فقط همین سرویس انتخابی اجرا می‌شود (بدون رفتن به سرویس‌های دیگر)'
                            : autoFailover
                              ? 'Automatically falls back to another provider on error (turn off to strictly test one model)'
                              : 'Strict mode: runs ONLY the selected provider'
                        }
                        onClick={() => setAutoFailover((prev) => !prev)}
                      >
                        <ShieldCheck size={14} aria-hidden="true" />
                        <span>
                          {lang === 'fa'
                            ? autoFailover
                              ? 'پشتیبان خودکار: روشن'
                              : 'فقط همین مدل'
                            : autoFailover
                              ? 'Failover: ON'
                              : 'Single Model'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSettingsOpen(true)}
                    >
                      <Settings size={14} aria-hidden="true" />
                      <span>{lang === 'fa' ? 'مدیریت کلیدها' : 'Manage Keys'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="method-grid">
                {pdfMeta.hasBookmarks && (
                  <button
                    type="button"
                    className={`method-card ${activeSplitMethod === 'bookmarks' ? 'is-active' : ''}`}
                    aria-pressed={activeSplitMethod === 'bookmarks'}
                    disabled={Boolean(aiStatus)}
                    onClick={handleUseBookmarks}
                  >
                    <span className="method-card-top">
                      <span className="method-card-head">
                        <Layers size={16} aria-hidden="true" />
                        <span>{t.modeBookmarks}</span>
                      </span>
                      {activeSplitMethod === 'bookmarks' && (
                        <span className="method-active-pill">
                          <Check size={12} aria-hidden="true" />
                          <span>{lang === 'fa' ? 'فعال' : 'Active'}</span>
                        </span>
                      )}
                    </span>
                    <span className="method-card-desc">{t.modeBookmarksDesc}</span>
                  </button>
                )}

                <button
                  type="button"
                  className={`method-card ${activeSplitMethod === 'local-scan' ? 'is-active' : ''}`}
                  aria-pressed={activeSplitMethod === 'local-scan'}
                  disabled={Boolean(aiStatus)}
                  onClick={() => void handleLocalScan()}
                >
                  <span className="method-card-top">
                    <span className="method-card-head">
                      <FileText size={16} aria-hidden="true" />
                      <span>
                        {lang === 'fa' ? 'اسکن هوشمند محلی (رایگان)' : 'Free Local Chapter Scan'}
                      </span>
                    </span>
                    {activeSplitMethod === 'local-scan' && (
                      <span className="method-active-pill">
                        <Check size={12} aria-hidden="true" />
                        <span>{lang === 'fa' ? 'فعال' : 'Active'}</span>
                      </span>
                    )}
                  </span>
                  <span className="method-card-desc">
                    {lang === 'fa'
                      ? 'تشخیص تیتر فصل‌های فارسی و انگلیسی داخل مرورگر بدون نیاز به کلید API'
                      : 'Finds Chapter / Unit headings locally inside your browser — zero API key'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`method-card is-ai ${
                    activeSplitMethod === 'ai-chapters' && activeAiProvider === primaryProvider
                      ? 'is-active'
                      : ''
                  }`}
                  aria-pressed={activeSplitMethod === 'ai-chapters' && activeAiProvider === primaryProvider}
                  disabled={Boolean(aiStatus)}
                  onClick={() => void handleAiDetect('ai-chapters')}
                >
                  <span className="method-card-top">
                    <span className="method-card-head">
                      {aiStatus ? (
                        <Loader2 size={16} className="spin" aria-hidden="true" />
                      ) : (
                        <Sparkles size={16} aria-hidden="true" />
                      )}
                      <span>{t.modeAiChapters}</span>
                    </span>
                    {activeSplitMethod === 'ai-chapters' && activeAiProvider === primaryProvider ? (
                      <span className="method-active-pill">
                        <Check size={12} aria-hidden="true" />
                        <span>{activeAiProvider.toUpperCase()}</span>
                      </span>
                    ) : (
                      <span className="method-ai-tag">{primaryProvider.toUpperCase()}</span>
                    )}
                  </span>
                  <span className="method-card-desc">{t.modeAiChaptersDesc}</span>
                </button>

                <button
                  type="button"
                  className={`method-card is-ai ${
                    activeSplitMethod === 'ai-topics' && activeAiProvider === primaryProvider
                      ? 'is-active'
                      : ''
                  }`}
                  aria-pressed={activeSplitMethod === 'ai-topics' && activeAiProvider === primaryProvider}
                  disabled={Boolean(aiStatus)}
                  onClick={() => void handleAiDetect('ai-topics')}
                >
                  <span className="method-card-top">
                    <span className="method-card-head">
                      <Sparkles size={16} aria-hidden="true" />
                      <span>{t.modeAiTopics}</span>
                    </span>
                    {activeSplitMethod === 'ai-topics' && activeAiProvider === primaryProvider ? (
                      <span className="method-active-pill">
                        <Check size={12} aria-hidden="true" />
                        <span>{activeAiProvider.toUpperCase()}</span>
                      </span>
                    ) : (
                      <span className="method-ai-tag">{primaryProvider.toUpperCase()}</span>
                    )}
                  </span>
                  <span className="method-card-desc">{t.modeAiTopicsDesc}</span>
                </button>

                <div className={`chunk-card ${activeSplitMethod === 'fixed' ? 'is-active' : ''}`}>
                  <div>
                    <div className="method-card-top">
                      <div className="method-card-head">
                        <Scissors size={16} aria-hidden="true" />
                        <span>{t.modeFixedPages}</span>
                      </div>
                      {activeSplitMethod === 'fixed' && (
                        <span className="method-active-pill">
                          <Check size={12} aria-hidden="true" />
                          <span>{lang === 'fa' ? 'فعال' : 'Active'}</span>
                        </span>
                      )}
                    </div>
                    <div className="method-card-desc">{t.modeFixedPagesDesc}</div>
                  </div>
                  <div className="chunk-controls">
                    <input
                      id="pages-per-chunk"
                      type="number"
                      min={5}
                      max={200}
                      aria-label={t.pagesPerChunkLabel}
                      value={pagesPerChunk}
                      onChange={(e) => setPagesPerChunk(Math.max(5, Number(e.target.value) || 25))}
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={Boolean(aiStatus)}
                      onClick={handleFixedChunks}
                    >
                      {t.applySplitBtn}
                    </button>
                  </div>
                </div>
              </div>

              {configuredProvidersCount === 0 ? (
                <div className="banner banner-info">
                  <div className="banner-content">
                    <Sparkles size={16} aria-hidden="true" />
                    <span>{t.aiNeedsKeyNotice}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-teal btn-sm"
                    onClick={() => setSettingsOpen(true)}
                  >
                    {t.openSettingsLink}
                  </button>
                </div>
              ) : (
                configuredProvidersCount >= 2 && (
                  <div className="banner banner-success">
                    <div className="banner-content">
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>
                        {lang === 'fa'
                          ? `سرویس پشتیبان خودکار فعال است (${configuredProvidersCount} سرویس آماده — اولویت: ${primaryProvider.toUpperCase()})`
                          : `Smart auto-failover active across ${configuredProvidersCount} providers (Primary: ${primaryProvider.toUpperCase()})`}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSettingsOpen(true)}
                    >
                      {t.settingsBtn}
                    </button>
                  </div>
                )
              )}

              {aiStatus && (
                <div className="processing-panel" role="status" aria-live="polite">
                  <div className="processing-top">
                    <div className="banner-content">
                      <Loader2 size={18} className="spin" aria-hidden="true" />
                      <strong>{aiStatus}</strong>
                    </div>
                    <div className="processing-controls">
                      <span className="timer-badge" dir="ltr">
                        {elapsedSeconds.toFixed(1)}s
                      </span>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={handleCancelAi}
                      >
                        <X size={14} aria-hidden="true" />
                        <span>{lang === 'fa' ? 'توقف / لغو' : 'Cancel'}</span>
                      </button>
                    </div>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill progress-indeterminate"
                      style={{
                        width:
                          processingStage === 1
                            ? '32%'
                            : processingStage === 2
                              ? '72%'
                              : '100%',
                      }}
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Chapters Editor Card */}
            <section className="card">
              {Object.keys(splitCache).length >= 2 && (
                <div className="cache-compare-bar">
                  <div className="cache-compare-pills">
                    <span className="field-label" style={{ fontSize: '0.8rem' }}>
                      {lang === 'fa' ? 'مقایسه سریع نتایج ذخیره‌شده:' : 'Compare Cached Results:'}
                    </span>
                    {Object.values(splitCache).map((entry) => {
                      const isCurrent = activeCacheKey === entry.key;
                      return (
                        <button
                          key={entry.key}
                          type="button"
                          className={`cache-pill ${isCurrent ? 'is-active' : ''}`}
                          onClick={() => handleApplyCachedResult(entry)}
                        >
                          {isCurrent && <Check size={12} aria-hidden="true" />}
                          <span>{entry.label}</span>
                          <span className="cache-pill-count">{entry.chapters.length}</span>
                        </button>
                      );
                    })}
                  </div>
                  {(activeSplitMethod === 'ai-chapters' || activeSplitMethod === 'ai-topics') && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={Boolean(aiStatus)}
                      title={
                        lang === 'fa'
                          ? 'اجرای مجدد با هوش مصنوعی (بدون استفاده از کش)'
                          : 'Re-run fresh AI detection (bypass cache)'
                      }
                      onClick={() => void handleAiDetect(activeSplitMethod, true)}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>{lang === 'fa' ? 'اجرای مجدد' : 'Re-run'}</span>
                    </button>
                  )}
                </div>
              )}

              <div className="chapters-header">
                <div>
                  <div className="chapters-title-row">
                    <h2 id="chapters-table-heading">{t.chaptersHeading}</h2>
                    {activeMethodLabel && (
                      <span className="active-method-badge">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>
                          {lang === 'fa'
                            ? `روش فعلی: ${activeMethodLabel}`
                            : `Method: ${activeMethodLabel}`}
                        </span>
                      </span>
                    )}
                  </div>
                  <p className="chapters-summary">{t.chaptersSummary(selectedCount, chapters.length)}</p>
                </div>

                <div className="chapters-tools">
                  {hasLongChapters && (
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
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

                  <div
                    className="offset-inline"
                    title={
                      lang === 'fa'
                        ? 'جابه‌جایی شماره صفحه همه فصل‌ها (وقتی شماره صفحه چاپی با PDF فرق دارد)'
                        : 'Shift all chapter page numbers (useful when printed page 1 differs from PDF page 1)'
                    }
                  >
                    <label htmlFor="page-offset-input">
                      {lang === 'fa' ? 'اختلاف صفحه:' : 'Offset:'}
                    </label>
                    <input
                      id="page-offset-input"
                      type="number"
                      value={pageOffset}
                      onChange={(e) => setPageOffset(Number(e.target.value) || 0)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={pageOffset === 0}
                      onClick={handleApplyPageOffset}
                    >
                      {t.applySplitBtn}
                    </button>
                  </div>
                </div>
              </div>

              {/* Visual Book Map Bar */}
              {selectedChapters.length > 0 && (
                <div className="book-map-wrap">
                  <div className="book-map-header">
                    <span>{t.bookMapLabel}</span>
                    <span>
                      {selectedChapters.reduce((sum, ch) => sum + Math.max(0, ch.endPage - ch.startPage + 1), 0)}{' '}
                      / {pdfMeta.pageCount} {t.pagesUnit}
                    </span>
                  </div>
                  <div className="book-map-bar" role="img" aria-label={t.bookMapLabel}>
                    {selectedChapters.map((ch, idx) => {
                      const count = Math.max(1, ch.endPage - ch.startPage + 1);
                      const tone = count > 40 ? 'tone-warn' : mapTones[idx % mapTones.length];
                      return (
                        <div
                          key={ch.id}
                          className={`book-map-seg ${tone}`}
                          style={{ flexGrow: count }}
                          title={`${ch.title} (${ch.startPage}–${ch.endPage} • ${count} ${t.pagesUnit})`}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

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
                onMergeNext={handleMergeNext}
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
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setPromptsOpen(true)}
                      >
                        {t.promptsBtn}
                      </button>
                      <a
                        href="https://notebooklm.google.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                      >
                        <span>{t.openNotebookLmBtn}</span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                )}

                <div className="naming-format-bar">
                  <div className="naming-group">
                    <label htmlFor="export-format-select" className="field-label">
                      {lang === 'fa' ? 'فرمت خروجی' : 'Export Format'}
                    </label>
                    <select
                      id="export-format-select"
                      value={pdfMeta.format === 'pdf' ? exportFormat : 'markdown'}
                      disabled={pdfMeta.format !== 'pdf'}
                      onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
                      className="text-input"
                    >
                      {pdfMeta.format === 'pdf' && (
                        <>
                          <option value="pdf">
                            {lang === 'fa' ? 'فایل‌های PDF + نقشه MD' : 'PDF Chapters + MD Map'}
                          </option>
                          <option value="markdown">
                            {lang === 'fa' ? 'فقط Markdown (.md) برای ایجنت‌ها' : 'Markdown (.md) for AI Agents'}
                          </option>
                          <option value="both">
                            {lang === 'fa' ? 'هر دو (PDF + Markdown)' : 'Both (PDF + Markdown)'}
                          </option>
                        </>
                      )}
                      {pdfMeta.format !== 'pdf' && (
                        <option value="markdown">
                          {lang === 'fa' ? 'Markdown (.md) + نقشه ارتباط' : 'Markdown (.md) + Knowledge Map'}
                        </option>
                      )}
                    </select>
                  </div>

                  <div className="naming-group">
                    <label htmlFor="naming-format-select" className="field-label">
                      {lang === 'fa' ? 'الگوی نام‌گذاری فایل‌ها' : 'File Naming'}
                    </label>
                    <select
                      id="naming-format-select"
                      value={namingFormat}
                      onChange={(e) => setNamingFormat(e.target.value as NamingFormat)}
                      className="text-input"
                    >
                      <option value="num-title">
                        {lang === 'fa' ? '01 - عنوان فصل' : '01 - Chapter Title'}
                      </option>
                      <option value="chapter-title">
                        {lang === 'fa' ? 'فصل 01 - عنوان فصل' : 'Chapter 01 - Title'}
                      </option>
                      <option value="book-num-title">
                        {lang === 'fa' ? 'نام کتاب - 01 - عنوان' : 'Book - 01 - Title'}
                      </option>
                    </select>
                  </div>

                  <div className="naming-group">
                    <label htmlFor="save-folder-select" className="field-label">
                      {lang === 'fa' ? 'ذخیره در کتابخانه من' : 'Save to My Library'}
                    </label>
                    <div className="naming-group-row">
                      <select
                        id="save-folder-select"
                        value={saveFolderId}
                        onChange={(e) => setSaveFolderId(e.target.value)}
                        className="text-input"
                      >
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className={`btn btn-sm ${savedNotice ? 'btn-success' : 'btn-secondary'}`}
                        onClick={handleSaveToLibrary}
                      >
                        {savedNotice ? <Check size={14} aria-hidden="true" /> : <Save size={14} aria-hidden="true" />}
                        <span>
                          {savedNotice
                            ? lang === 'fa'
                              ? 'ذخیره شد!'
                              : 'Saved!'
                            : lang === 'fa'
                              ? 'ذخیره'
                              : 'Save'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="export-actions-row">
                  <button
                    type="button"
                    className="btn btn-teal btn-lg"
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

                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    disabled={selectedCount === 0 || Boolean(exportProgress) || Boolean(aiStatus)}
                    onClick={() => void handleDirectSendToNotebookLM()}
                  >
                    <Send size={16} aria-hidden="true" />
                    <span>
                      {extensionConnected
                        ? lang === 'fa'
                          ? 'ارسال مستقیم به NotebookLM ✅'
                          : 'Send Directly to NotebookLM ✅'
                        : lang === 'fa'
                          ? 'ارسال مستقیم (افزونه / Drive)'
                          : 'Direct Send (Extension / Drive)'}
                    </span>
                  </button>
                </div>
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

        {/* Educational Assistant Prompt Library Highlight */}
        <section className="card assistant-card">
          <div className="assistant-card-content">
            <div className="assistant-badge">
              <BookOpenCheck size={20} aria-hidden="true" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>
                {lang === 'fa'
                  ? 'کتابخانه پرامپت‌های NotebookLM: ۲۸ پرامپت برای همه محصولات خروجی'
                  : 'NotebookLM Product Prompt Library: 28 Curated Prompts'}
              </h2>
              <p className="field-help" style={{ marginBlockStart: '0.25rem' }}>
                {lang === 'fa'
                  ? 'دسته‌بندی‌شده دقیق برای چت، اسلایدها (۶ نمونه)، پادکست، ویدیو، نقشه ذهنی، گزارش و آزمون/فلش‌کارت — با جستجوی زنده و دوزبانه.'
                  : 'Organized by every NotebookLM product: Chat, Slide Deck (6 decks), Audio, Video, Mind Map, Reports, and Flashcards/Quiz.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-teal"
            onClick={() => setPromptsOpen(true)}
          >
            <BookOpenCheck size={16} aria-hidden="true" />
            <span>
              {lang === 'fa' ? 'باز کردن کتابخانه پرامپت‌ها' : 'Open Prompt Library'}
            </span>
          </button>
        </section>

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
        isSignedIn={Boolean(userProfile)}
        primaryProvider={primaryProvider}
        configs={providerConfigs}
        healthMap={healthMap}
        onUpdateHealth={setHealthMap}
        theme={theme}
        onSave={handleSaveSettings}
      />

      <PromptsDialog
        open={promptsOpen}
        onClose={() => setPromptsOpen(false)}
        lang={lang}
      />

      <GuideDialog
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        lang={lang}
      />

      <LibraryDialog
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        lang={lang}
        isSignedIn={Boolean(userProfile)}
        folders={folders}
        savedBooks={savedBooks}
        hasLoadedPdf={Boolean(pdfMeta)}
        onCreateFolder={handleCreateFolder}
        onDeleteFolder={handleDeleteFolder}
        onApplySavedChapters={handleApplySavedChapters}
        onDeleteBook={handleDeleteSavedBook}
      />

      <UsageReportDialog
        open={usageOpen}
        onClose={() => setUsageOpen(false)}
        lang={lang}
        lastReport={lastUsageReport}
        cumulative={cumulativeUsage}
        onResetStats={handleResetUsageStats}
      />

      {pdfMeta && (
        <CitationDialog
          open={citationOpen}
          onClose={() => setCitationOpen(false)}
          lang={lang}
          citation={pdfMeta.citation}
          onChangeCitation={handleUpdateCitation}
        />
      )}

      <DirectSendDialog
        open={directSendOpen}
        onClose={() => setDirectSendOpen(false)}
        lang={lang}
        extensionConnected={extensionConnected}
        hasReadyBook={Boolean(pdfMeta && selectedCount > 0)}
        onTriggerDirectSend={() => void handleDirectSendToNotebookLM()}
      />

      <AuthDialog
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        lang={lang}
      />

      {userProfile && (
        <AccountDialog
          open={accountOpen}
          onClose={() => setAccountOpen(false)}
          lang={lang}
          profile={userProfile}
          hasUsageStats={cumulativeUsage.totalRequests > 0}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenUsage={() => setUsageOpen(true)}
          onOpenAdmin={() => setAdminOpen(true)}
          onConfirmSignOut={() => void signOutUser()}
        />
      )}

      {userProfile?.role === 'admin' && (
        <AdminDialog
          open={adminOpen}
          onClose={() => setAdminOpen(false)}
          lang={lang}
        />
      )}
    </>
  );
}
