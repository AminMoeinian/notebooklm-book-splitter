import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { ChapterItem, DocumentCitation, Language } from '../types';
import { translations } from '../i18n';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export type PdfJsDocument = pdfjsLib.PDFDocumentProxy;

let idCounter = 0;
export function createChapterId(): string {
  idCounter += 1;
  return `ch-${Date.now()}-${idCounter}`;
}

export async function loadPdfDocument(bytes: Uint8Array): Promise<PdfJsDocument> {
  // Pass a copy so pdf.js worker transfer doesn't detach the caller's buffer
  const copy = bytes.slice();
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  return loadingTask.promise;
}

interface RawOutlineEntry {
  title: string;
  pageNumber: number; // 1-based
}

async function resolveOutlinePage(
  pdfDoc: PdfJsDocument,
  dest: string | unknown[] | null | undefined
): Promise<number | null> {
  if (!dest) return null;
  try {
    let explicitDest: unknown[] | null = null;
    if (typeof dest === 'string') {
      explicitDest = (await pdfDoc.getDestination(dest)) as unknown[] | null;
    } else if (Array.isArray(dest)) {
      explicitDest = dest;
    }
    if (!explicitDest || explicitDest.length === 0) return null;
    const ref = explicitDest[0];
    if (typeof ref === 'number') {
      return ref + 1;
    }
    if (ref && typeof ref === 'object') {
      const pageIndex = await pdfDoc.getPageIndex(ref as Parameters<PdfJsDocument['getPageIndex']>[0]);
      return pageIndex + 1;
    }
  } catch {
    return null;
  }
  return null;
}

export async function extractChaptersFromBookmarks(
  pdfDoc: PdfJsDocument,
  lang: Language
): Promise<ChapterItem[]> {
  const outline = await pdfDoc.getOutline();
  if (!outline || outline.length === 0) return [];

  // Prefer top-level bookmarks. If there are very few top-level entries (e.g. only 2-3 "Parts")
  // that each have child chapters, flatten one level so we get actual chapters.
  const hasRichChildren =
    outline.length <= 6 &&
    outline.some((item) => item.items && item.items.length >= 2);

  const rawEntries: RawOutlineEntry[] = [];

  const collect = async (items: typeof outline, depth: number) => {
    for (const item of items) {
      const title = (item.title || '').replace(/\s+/g, ' ').trim();
      const pageNumber = await resolveOutlinePage(pdfDoc, item.dest);
      if (title && pageNumber !== null && pageNumber >= 1 && pageNumber <= pdfDoc.numPages) {
        if (!hasRichChildren || depth === 1 || !item.items || item.items.length === 0) {
          rawEntries.push({ title, pageNumber });
        }
      }
      if (hasRichChildren && depth === 0 && item.items && item.items.length > 0) {
        await collect(item.items, 1);
      }
    }
  };

  await collect(outline, 0);

  if (rawEntries.length < 2) return [];

  // Sort by page number and deduplicate entries that start on the exact same page
  rawEntries.sort((a, b) => a.pageNumber - b.pageNumber);
  const deduped: RawOutlineEntry[] = [];
  for (const entry of rawEntries) {
    if (deduped.length === 0 || deduped[deduped.length - 1].pageNumber !== entry.pageNumber) {
      deduped.push(entry);
    }
  }

  const chapters: ChapterItem[] = [];
  const totalPages = pdfDoc.numPages;

  // Include front matter if the first bookmark starts after page 1
  if (deduped[0].pageNumber > 1) {
    chapters.push({
      id: createChapterId(),
      title: translations[lang].frontMatterTitle,
      startPage: 1,
      endPage: deduped[0].pageNumber - 1,
      source: 'bookmark',
      selected: false,
    });
  }

  for (let i = 0; i < deduped.length; i++) {
    const startPage = deduped[i].pageNumber;
    const endPage = i + 1 < deduped.length ? deduped[i + 1].pageNumber - 1 : totalPages;
    if (endPage >= startPage) {
      chapters.push({
        id: createChapterId(),
        title: deduped[i].title,
        startPage,
        endPage,
        source: 'bookmark',
        selected: true,
      });
    }
  }

  return chapters;
}

export function createFixedPageChunks(
  totalPages: number,
  pagesPerChunk: number,
  lang: Language
): ChapterItem[] {
  const safeSize = Math.max(1, Math.min(totalPages, Math.floor(pagesPerChunk) || 25));
  const chapters: ChapterItem[] = [];
  let partNum = 1;

  for (let start = 1; start <= totalPages; start += safeSize) {
    const end = Math.min(totalPages, start + safeSize - 1);
    chapters.push({
      id: createChapterId(),
      title: `${translations[lang].partLabel(partNum)} (${start}-${end})`,
      startPage: start,
      endPage: end,
      source: 'chunk',
      selected: true,
    });
    partNum += 1;
  }

  return chapters;
}

export interface GeminiBookContext {
  totalPages: number;
  isLikelyScanned: boolean;
  tocText: string;
  pageHeadingsSample: string;
  tocImagesBase64: Array<{ pageNumber: number; base64: string }>;
}

async function getPageText(pdfDoc: PdfJsDocument, pageNumber: number): Promise<string> {
  const page = await pdfDoc.getPage(pageNumber);
  const content = await page.getTextContent();
  return content.items
    .map((item) => ('str' in item ? item.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function renderPageAsJpegBase64(pdfDoc: PdfJsDocument, pageNumber: number): Promise<string> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 0.75 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  await page.render({ canvasContext: ctx, viewport }).promise;
  const dataUrl = canvas.toDataURL('image/jpeg', 0.55);
  return dataUrl.split(',')[1] || '';
}

export async function extractContextForGemini(pdfDoc: PdfJsDocument): Promise<GeminiBookContext> {
  const totalPages = pdfDoc.numPages;
  const frontLimit = Math.min(totalPages, 14);

  const frontTexts: string[] = [];
  let totalFrontChars = 0;

  for (let p = 1; p <= frontLimit; p++) {
    const text = await getPageText(pdfDoc, p);
    totalFrontChars += text.length;
    if (text.length > 0) {
      frontTexts.push(`[PDF Page ${p}]\n${text.slice(0, 650)}`);
    }
  }

  const isLikelyScanned = totalFrontChars < 220;

  // For scanned books, render up to 6 front pages as lightweight JPEG images for fast Vision upload
  const tocImagesBase64: Array<{ pageNumber: number; base64: string }> = [];
  if (isLikelyScanned) {
    const imgLimit = Math.min(totalPages, 6);
    for (let p = 1; p <= imgLimit; p++) {
      const base64 = await renderPageAsJpegBase64(pdfDoc, p);
      if (base64) {
        tocImagesBase64.push({ pageNumber: p, base64 });
      }
    }
  }

  // Sample up to 24 evenly spaced pages across the book for fast page-offset calibration
  const headingSamples: string[] = [];
  if (!isLikelyScanned && totalPages > frontLimit) {
    const remaining = totalPages - frontLimit;
    const step = Math.max(1, Math.ceil(remaining / 24));
    for (let p = frontLimit + 1; p <= totalPages; p += step) {
      const text = await getPageText(pdfDoc, p);
      if (text.length > 0) {
        headingSamples.push(`[PDF Page ${p}]: ${text.slice(0, 120)}`);
      }
    }
  }

  return {
    totalPages,
    isLikelyScanned,
    tocText: frontTexts.join('\n\n'),
    pageHeadingsSample: headingSamples.join('\n'),
    tocImagesBase64,
  };
}

/**
 * 100% Free, Zero-API-Key local heuristic chapter scanner.
 * Scans page openings for Persian & English chapter/unit headings.
 */
export async function detectChaptersLocally(
  pdfDoc: PdfJsDocument,
  lang: Language
): Promise<ChapterItem[]> {
  const totalPages = pdfDoc.numPages;
  const headingRegex =
    /^(?:chapter|unit|lesson|module|part)\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten)\b|^(?:فصل|بخش|درس|گفتار)\s+(?:[۰-۹\d]+|اول|دوم|سوم|چهارم|پنجم|ششم|هفتم|هشتم|نهم|دهم|یازدهم|دوازدهم)/i;

  const hits: Array<{ title: string; pageNumber: number }> = [];

  for (let p = 1; p <= totalPages; p++) {
    const text = await getPageText(pdfDoc, p);
    if (!text) continue;
    const head = text.slice(0, 140).trim();
    if (headingRegex.test(head)) {
      // Avoid duplicate running headers on consecutive pages
      const cleanTitle = head.slice(0, 75).replace(/\s+/g, ' ').trim();
      const prev = hits[hits.length - 1];
      if (!prev || (p - prev.pageNumber >= 3 && prev.title.slice(0, 22) !== cleanTitle.slice(0, 22))) {
        hits.push({ title: cleanTitle, pageNumber: p });
      }
    }
  }

  if (hits.length < 2) return [];

  const chapters: ChapterItem[] = [];
  if (hits[0].pageNumber > 1) {
    chapters.push({
      id: createChapterId(),
      title: translations[lang].frontMatterTitle,
      startPage: 1,
      endPage: hits[0].pageNumber - 1,
      source: 'heuristic',
      selected: false,
    });
  }

  for (let i = 0; i < hits.length; i++) {
    const startPage = hits[i].pageNumber;
    const endPage = i + 1 < hits.length ? hits[i + 1].pageNumber - 1 : totalPages;
    if (endPage >= startPage) {
      chapters.push({
        id: createChapterId(),
        title: hits[i].title,
        startPage,
        endPage,
        source: 'heuristic',
        selected: true,
      });
    }
  }

  return chapters;
}

export async function extractPdfCitation(
  pdfDoc: PdfJsDocument,
  fileName: string
): Promise<DocumentCitation> {
  const fallbackTitle = fileName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
  try {
    const meta = await pdfDoc.getMetadata();
    const info = (meta?.info || {}) as Record<string, unknown>;
    const rawDate = String(info.CreationDate || info.ModDate || '');
    const yearMatch = rawDate.match(/(19|20|13|14)\d{2}/);
    return {
      title: String(info.Title || '').trim() || fallbackTitle,
      author: String(info.Author || '').trim(),
      year: yearMatch ? yearMatch[0] : String(new Date().getFullYear()),
      publisher: String(info.Producer || info.Creator || '').slice(0, 60).trim(),
    };
  } catch {
    return {
      title: fallbackTitle,
      author: '',
      year: String(new Date().getFullYear()),
      publisher: '',
    };
  }
}

export async function extractPdfRangeMarkdown(
  pdfDoc: PdfJsDocument,
  chapter: ChapterItem
): Promise<string> {
  const safeStart = Math.max(1, Math.min(pdfDoc.numPages, chapter.startPage));
  const safeEnd = Math.max(safeStart, Math.min(pdfDoc.numPages, chapter.endPage));
  const parts: string[] = [
    `# ${chapter.title}`,
    `> Source pages: ${safeStart}–${safeEnd}`,
    '',
  ];

  for (let p = safeStart; p <= safeEnd; p++) {
    const text = await getPageText(pdfDoc, p);
    if (text) {
      parts.push(`<!-- Page ${p} -->\n${text}`);
    }
  }
  return parts.join('\n\n');
}
