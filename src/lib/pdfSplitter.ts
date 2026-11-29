import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import type { ChapterItem, ExportProgress, Language } from '../types';
import { translations } from '../i18n';
import { promptTemplates } from '../data/prompts';

function sanitizeFileName(name: string): string {
  return name
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 75) || 'section';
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

export async function downloadSingleChapter(
  sourceBytes: Uint8Array,
  chapter: ChapterItem,
  indexNumber: number
): Promise<void> {
  const sourceDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const pdfBytes = await extractRangeBytes(sourceDoc, chapter.startPage, chapter.endPage);
  const prefix = String(indexNumber).padStart(2, '0');
  const fileName = `${prefix}_${sanitizeFileName(chapter.title)}.pdf`;
  triggerDownload(new Blob([pdfBytes as BlobPart], { type: 'application/pdf' }), fileName);
}

export async function exportChaptersAsZip(params: {
  sourceBytes: Uint8Array;
  originalFileName: string;
  chapters: ChapterItem[];
  lang: Language;
  onProgress?: (progress: ExportProgress) => void;
}): Promise<void> {
  const { sourceBytes, originalFileName, chapters, lang, onProgress } = params;
  const selected = chapters.filter((c) => c.selected);
  if (selected.length === 0) return;

  const sourceDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const zip = new JSZip();
  const baseName = sanitizeFileName(originalFileName.replace(/\.pdf$/i, ''));
  const folder = zip.folder(`${baseName}_NotebookLM`) || zip;
  const padWidth = selected.length >= 100 ? 3 : 2;

  for (let i = 0; i < selected.length; i++) {
    const ch = selected[i];
    onProgress?.({
      current: i + 1,
      total: selected.length,
      currentTitle: ch.title,
    });

    const pdfBytes = await extractRangeBytes(sourceDoc, ch.startPage, ch.endPage);
    const num = String(i + 1).padStart(padWidth, '0');
    const fileName = `${num}_${sanitizeFileName(ch.title)}.pdf`;
    folder.file(fileName, pdfBytes);

    // Yield to browser paint loop so progress bar updates smoothly on large books
    await new Promise((r) => setTimeout(r, 0));
  }

  // Include a complete guide & all 21 NotebookLM academic prompts in the ZIP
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

  folder.file('00_NotebookLM_Study_Prompts.txt', guideContent);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(zipBlob, `${baseName}_NotebookLM_Chapters.zip`);
}
