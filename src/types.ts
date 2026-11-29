export type Language = 'fa' | 'en';

export type ThemePreference = 'system' | 'light' | 'dark';

export type AiProvider = 'gemini' | 'groq' | 'openrouter';

export type NamingFormat = 'num-title' | 'chapter-title' | 'book-num-title';

export type ChapterSource = 'bookmark' | 'heuristic' | 'ai-chapters' | 'ai-topics' | 'chunk' | 'manual';

export interface ChapterItem {
  id: string;
  title: string;
  startPage: number;
  endPage: number;
  source: ChapterSource;
  selected: boolean;
}

export interface PdfMeta {
  fileName: string;
  fileSize: number;
  pageCount: number;
  hasBookmarks: boolean;
}

export type GeminiModel = string;

export interface RemoteGeminiModel {
  id: string;
  displayName: string;
}

export interface ExportProgress {
  current: number;
  total: number;
  currentTitle: string;
}

export interface AiUsageReport {
  provider: AiProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  durationMs: number;
  chaptersFound: number;
  timestamp: number;
}

export interface CumulativeUsageStats {
  totalRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
}

export interface SavedBookEntry {
  id: string;
  fileName: string;
  pageCount: number;
  folderId: string;
  chapters: ChapterItem[];
  savedAt: number;
}

export interface LibraryFolder {
  id: string;
  name: string;
}

