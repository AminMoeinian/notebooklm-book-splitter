export type Language = 'fa' | 'en';

export type ThemePreference = 'system' | 'light' | 'dark';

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

export type GeminiModel =
  | 'gemini-2.5-flash'
  | 'gemini-2.5-pro'
  | 'gemini-2.5-flash-lite'
  | 'gemini-2.0-flash';

export interface ExportProgress {
  current: number;
  total: number;
  currentTitle: string;
}
