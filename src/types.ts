export type Language = 'fa' | 'en';

export type ThemePreference = 'system' | 'light' | 'dark';

export type AiProvider = 'groq' | 'cerebras' | 'gemini' | 'openrouter' | 'mistral' | 'custom';

export interface ProviderCredential {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export type ProviderConfigMap = Record<AiProvider, ProviderCredential>;

export interface ProviderHealth {
  ok: boolean;
  latencyMs?: number;
  remainingRequests?: string;
  remainingTokens?: string;
  error?: string;
  checkedAt: number;
}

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
  fallbackTrail: string[];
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
