import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import type {
  ChapterItem,
  DocumentCitation,
  ExportFormat,
  ExportProgress,
  Language,
  NamingFormat,
} from '../types';
import { translations } from '../i18n';
import { promptTemplates } from '../data/prompts';
import { extractPdfRangeMarkdown, type PdfJsDocument } from './pdfAnalyzer';
import { buildMasterMapMarkdown, formatCitations, type ChapterExportDescriptor } from './knowledgeMap';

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
  ext?: 'pdf' | 'md';
}): string {
  const { indexNumber, padWidth, chapterTitle, bookBaseName, format, lang, ext = 'pdf' } = params;
  const num = String(indexNumber).padStart(padWidth, '0');
  const cleanTitle = sanitizeFileName(chapterTitle);
  const cleanBook = sanitizeFileName(bookBaseName).slice(0, 32);

  if (format === 'chapter-title') {
    const prefix = lang === 'fa' ? `فصل ${num}` : `Chapter ${num}`;
    return `${prefix} - ${cleanTitle}.${ext}`;
  }
  if (format === 'book-num-title') {
    return `${cleanBook} - ${num} - ${cleanTitle}.${ext}`;
  }
  return `${num} - ${cleanTitle}.${ext}`;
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
  sourceBytes: Uint8Array | null;
  pdfDoc: PdfJsDocument | null;
  chapter: ChapterItem;
  indexNumber: number;
  originalFileName: string;
  namingFormat: NamingFormat;
  exportFormat: ExportFormat;
  lang: Language;
}): Promise<void> {
  const { sourceBytes, pdfDoc, chapter, indexNumber, originalFileName, namingFormat, exportFormat, lang } =
    params;
  const bookBaseName = originalFileName.replace(/\.(pdf|epub|docx|pptx)$/i, '');

  const wantMarkdownOnly = exportFormat === 'markdown' || !sourceBytes;
  if (wantMarkdownOnly) {
    const md =
      chapter.markdownContent ||
      (pdfDoc ? await extractPdfRangeMarkdown(pdfDoc, chapter) : `# ${chapter.title}`);
    const fileName = formatChapterFileName({
      indexNumber,
      padWidth: 2,
      chapterTitle: chapter.title,
      bookBaseName,
      format: namingFormat,
      lang,
      ext: 'md',
    });
    triggerDownload(new Blob([md], { type: 'text/markdown;charset=utf-8' }), fileName);
    return;
  }

  const sourceDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const pdfBytes = await extractRangeBytes(sourceDoc, chapter.startPage, chapter.endPage);
  const fileName = formatChapterFileName({
    indexNumber,
    padWidth: 2,
    chapterTitle: chapter.title,
    bookBaseName,
    format: namingFormat,
    lang,
    ext: 'pdf',
  });
  triggerDownload(new Blob([pdfBytes as BlobPart], { type: 'application/pdf' }), fileName);
}

export async function exportChaptersAsZip(params: {
  sourceBytes: Uint8Array | null;
  pdfDoc: PdfJsDocument | null;
  originalFileName: string;
  citation: DocumentCitation;
  chapters: ChapterItem[];
  namingFormat: NamingFormat;
  exportFormat: ExportFormat;
  lang: Language;
  onProgress?: (progress: ExportProgress) => void;
}): Promise<void> {
  const {
    sourceBytes,
    pdfDoc,
    originalFileName,
    citation,
    chapters,
    namingFormat,
    exportFormat,
    lang,
    onProgress,
  } = params;

  const selected = chapters.filter((c) => c.selected);
  if (selected.length === 0) return;

  const hasPdfSource = Boolean(sourceBytes);
  const includePdf = hasPdfSource && (exportFormat === 'pdf' || exportFormat === 'both');
  const includeMarkdown = !hasPdfSource || exportFormat === 'markdown' || exportFormat === 'both';

  const sourceDoc = includePdf && sourceBytes
    ? await PDFDocument.load(sourceBytes, { ignoreEncryption: true })
    : null;

  const zip = new JSZip();
  const bookBaseName = originalFileName.replace(/\.(pdf|epub|docx|pptx)$/i, '');
  const safeFolder = sanitizeFileName(bookBaseName).replace(/\s+/g, '_');
  const folder = zip.folder(`${safeFolder}_NotebookAssistant`) || zip;
  const padWidth = selected.length >= 100 ? 3 : 2;

  const descriptors: ChapterExportDescriptor[] = [];

  for (let i = 0; i < selected.length; i++) {
    const ch = selected[i];
    onProgress?.({
      current: i + 1,
      total: selected.length,
      currentTitle: ch.title,
    });

    let primaryFileName = '';

    if (includePdf && sourceDoc) {
      const pdfBytes = await extractRangeBytes(sourceDoc, ch.startPage, ch.endPage);
      const pdfFileName = formatChapterFileName({
        indexNumber: i + 1,
        padWidth,
        chapterTitle: ch.title,
        bookBaseName,
        format: namingFormat,
        lang,
        ext: 'pdf',
      });
      folder.file(pdfFileName, pdfBytes);
      primaryFileName = pdfFileName;
    }

    // Extract or reuse clean Markdown for .md export AND for local relationship map analysis
    const mdText =
      ch.markdownContent ||
      (pdfDoc ? await extractPdfRangeMarkdown(pdfDoc, ch) : `# ${ch.title}`);

    if (includeMarkdown) {
      const mdFileName = formatChapterFileName({
        indexNumber: i + 1,
        padWidth,
        chapterTitle: ch.title,
        bookBaseName,
        format: namingFormat,
        lang,
        ext: 'md',
      });
      folder.file(mdFileName, mdText);
      if (!primaryFileName) primaryFileName = mdFileName;
    }

    descriptors.push({
      chapter: ch,
      fileName: primaryFileName,
      markdownText: mdText,
    });

    await new Promise((r) => setTimeout(r, 0));
  }

  // 1. Always include 100% locally generated Master Map & Cross-Chapter Relationship Graph (.md)
  const masterMapMd = buildMasterMapMarkdown({
    bookTitle: citation.title || bookBaseName,
    citation,
    items: descriptors,
    lang,
  });
  folder.file('00 - Master Map & Relationships.md', masterMapMd);

  // 2. Always include BibTeX citation file for researchers
  const cites = formatCitations(citation);
  folder.file('00 - Citation.bib', cites.bibtex);

  // 3. Include complete NotebookLM Prompt Handbook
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
  triggerDownload(zipBlob, `${safeFolder}_NotebookAssistant.zip`);
}

export interface DirectSendFilePayload {
  name: string;
  mimeType: string;
  base64: string;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function utf8ToBase64(text: string): string {
  return uint8ToBase64(new TextEncoder().encode(text));
}

export async function buildFilesForDirectSend(params: {
  sourceBytes: Uint8Array | null;
  pdfDoc: PdfJsDocument | null;
  originalFileName: string;
  citation: DocumentCitation;
  chapters: ChapterItem[];
  namingFormat: NamingFormat;
  exportFormat: ExportFormat;
  lang: Language;
  onProgress?: (progress: ExportProgress) => void;
}): Promise<DirectSendFilePayload[]> {
  const {
    sourceBytes,
    pdfDoc,
    originalFileName,
    citation,
    chapters,
    namingFormat,
    exportFormat,
    lang,
    onProgress,
  } = params;

  const selected = chapters.filter((c) => c.selected);
  if (selected.length === 0) return [];

  const hasPdfSource = Boolean(sourceBytes);
  const includePdf = hasPdfSource && (exportFormat === 'pdf' || exportFormat === 'both');
  const includeMarkdown = !hasPdfSource || exportFormat === 'markdown' || exportFormat === 'both';

  const sourceDoc =
    includePdf && sourceBytes
      ? await PDFDocument.load(sourceBytes, { ignoreEncryption: true })
      : null;

  const bookBaseName = originalFileName.replace(/\.(pdf|epub|docx|pptx)$/i, '');
  const padWidth = selected.length >= 100 ? 3 : 2;
  const payloads: DirectSendFilePayload[] = [];
  const descriptors: ChapterExportDescriptor[] = [];

  for (let i = 0; i < selected.length; i++) {
    const ch = selected[i];
    onProgress?.({ current: i + 1, total: selected.length, currentTitle: ch.title });

    let primaryFileName = '';
    if (includePdf && sourceDoc) {
      const pdfBytes = await extractRangeBytes(sourceDoc, ch.startPage, ch.endPage);
      const pdfFileName = formatChapterFileName({
        indexNumber: i + 1,
        padWidth,
        chapterTitle: ch.title,
        bookBaseName,
        format: namingFormat,
        lang,
        ext: 'pdf',
      });
      payloads.push({
        name: pdfFileName,
        mimeType: 'application/pdf',
        base64: uint8ToBase64(pdfBytes),
      });
      primaryFileName = pdfFileName;
    }

    const mdText =
      ch.markdownContent ||
      (pdfDoc ? await extractPdfRangeMarkdown(pdfDoc, ch) : `# ${ch.title}`);

    if (includeMarkdown) {
      const mdFileName = formatChapterFileName({
        indexNumber: i + 1,
        padWidth,
        chapterTitle: ch.title,
        bookBaseName,
        format: namingFormat,
        lang,
        ext: 'md',
      });
      payloads.push({
        name: mdFileName,
        mimeType: 'text/markdown',
        base64: utf8ToBase64(mdText),
      });
      if (!primaryFileName) primaryFileName = mdFileName;
    }

    descriptors.push({ chapter: ch, fileName: primaryFileName, markdownText: mdText });
    await new Promise((r) => setTimeout(r, 0));
  }

  const masterMapMd = buildMasterMapMarkdown({
    bookTitle: citation.title || bookBaseName,
    citation,
    items: descriptors,
    lang,
  });

  payloads.unshift({
    name: '00 - Master Map & Relationships.md',
    mimeType: 'text/markdown',
    base64: utf8ToBase64(masterMapMd),
  });

  return payloads;
}
