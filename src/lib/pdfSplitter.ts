import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import type { ChapterItem, ExportProgress, Language, NamingFormat } from '../types';
import { translations } from '../i18n';
import { promptTemplates } from '../data/prompts';

function sanitizeFileName(name: string): string {
  return (
    name
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 85) || 'section'
  );
}

export function formatChapterFileName(params: {
  indexNumber: number;
  padWidth: number;
  chapterTitle: string;
  bookBaseName: string;
  format: NamingFormat;
  lang: Language;
}): string {
  const { indexNumber, padWidth, chapterTitle, bookBaseName, format, lang } = params;
  const num = String(indexNumber).padStart(padWidth, '0');
  const cleanTitle = sanitizeFileName(chapterTitle);
  const cleanBook = sanitizeFileName(bookBaseName).slice(0, 32);

  if (format === 'chapter-title') {
    const prefix = lang === 'fa' ? `فصل ${num}` : `Chapter ${num}`;
    return `${prefix} - ${cleanTitle}.pdf`;
  }
  if (format === 'book-num-title') {
    return `${cleanBook} - ${num} - ${cleanTitle}.pdf`;
  }
  return `${num} - ${cleanTitle}.pdf`;
}

function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function extractRangeBytes(
  sourceDoc: PDFDocument,
  startPage: number,
  endPage: number
): Promise<Uint8Array> {
  const newDoc = await PDFDocument.create();
  const total = sourceDoc.getPageCount();
  const safeStart = Math.max(1, Math.min(total, startPage));
  const safeEnd = Math.max(safeStart, Math.min(total, endPage));

  const indices: number[] = [];
  for (let p = safeStart; p <= safeEnd; p++) {
    indices.push(p - 1);
  }

  const copiedPages = await newDoc.copyPages(sourceDoc, indices);
  for (const page of copiedPages) {
    newDoc.addPage(page);
  }
  return newDoc.save();
}

export async function downloadSingleChapter(params: {
  sourceBytes: Uint8Array;
  chapter: ChapterItem;
  indexNumber: number;
  originalFileName: string;
  namingFormat: NamingFormat;
  lang: Language;
}): Promise<void> {
  const { sourceBytes, chapter, indexNumber, originalFileName, namingFormat, lang } = params;
  const sourceDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const pdfBytes = await extractRangeBytes(sourceDoc, chapter.startPage, chapter.endPage);
  const bookBaseName = originalFileName.replace(/\.pdf$/i, '');
  const fileName = formatChapterFileName({
    indexNumber,
    padWidth: 2,
    chapterTitle: chapter.title,
    bookBaseName,
    format: namingFormat,
    lang,
  });
  triggerDownload(new Blob([pdfBytes as BlobPart], { type: 'application/pdf' }), fileName);
}

export async function exportChaptersAsZip(params: {
  sourceBytes: Uint8Array;
  originalFileName: string;
  chapters: ChapterItem[];
  namingFormat: NamingFormat;
  lang: Language;
  onProgress?: (progress: ExportProgress) => void;
}): Promise<void> {
  const { sourceBytes, originalFileName, chapters, namingFormat, lang, onProgress } = params;
  const selected = chapters.filter((c) => c.selected);
  if (selected.length === 0) return;

  const sourceDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const zip = new JSZip();
  const bookBaseName = originalFileName.replace(/\.pdf$/i, '');
  const safeFolder = sanitizeFileName(bookBaseName).replace(/\s+/g, '_');
  const folder = zip.folder(`${safeFolder}_NotebookLM`) || zip;
  const padWidth = selected.length >= 100 ? 3 : 2;

  for (let i = 0; i < selected.length; i++) {
    const ch = selected[i];
    onProgress?.({
      current: i + 1,
      total: selected.length,
      currentTitle: ch.title,
    });

    const pdfBytes = await extractRangeBytes(sourceDoc, ch.startPage, ch.endPage);
    const fileName = formatChapterFileName({
      indexNumber: i + 1,
      padWidth,
      chapterTitle: ch.title,
      bookBaseName,
      format: namingFormat,
      lang,
    });
    folder.file(fileName, pdfBytes);

    await new Promise((r) => setTimeout(r, 0));
  }

  const t = translations[lang];
  const promptLines = promptTemplates.flatMap((p) => [
    `### ${p.title[lang]}`,
    p.text[lang],
    '',
  ]);

  const guideContent = [
    t.howToUseTitle,
    '='.repeat(55),
    `1. ${t.howToStep1}`,
    `2. ${t.howToStep2}`,
    `3. ${t.howToStep3}`,
    `4. ${t.howToStep4}`,
    '',
    t.promptsTitle,
    '='.repeat(55),
    '',
    ...promptLines,
  ].join('\n');

  folder.file('00 - NotebookLM Study Prompts.txt', guideContent);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(zipBlob, `${safeFolder}_NotebookLM_Chapters.zip`);
}
