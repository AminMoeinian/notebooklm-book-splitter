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
