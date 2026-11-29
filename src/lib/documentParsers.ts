import JSZip from 'jszip';
import type { ChapterItem, DocumentCitation, Language } from '../types';
import { createChapterId } from './pdfAnalyzer';

export interface ParsedRichDocument {
  chapters: ChapterItem[];
  pageCount: number;
  unitLabel: 'slide' | 'section';
  citation: DocumentCitation;
}

function cleanText(raw: string): string {
  return raw.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function extractYear(raw: string | undefined): string {
  if (!raw) return String(new Date().getFullYear());
  const m = raw.match(/(19|20|13|14)\d{2}/);
  return m ? m[0] : String(new Date().getFullYear());
}

function resolveRelativePath(basePath: string, relPath: string): string {
  const cleanRel = relPath.split('#')[0];
  const baseParts = basePath.split('/').slice(0, -1);
  for (const part of cleanRel.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') baseParts.pop();
    else baseParts.push(part);
  }
  return baseParts.join('/');
}

function htmlToMarkdown(htmlString: string): { title: string; markdown: string } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, 'text/html');
  const body = doc.body || doc.documentElement;
  if (!body) return { title: '', markdown: '' };

  // Remove script/style noise
  body.querySelectorAll('script, style, nav').forEach((el) => el.remove());

  const firstHeading =
    body.querySelector('h1, h2, h3, title')?.textContent?.replace(/\s+/g, ' ').trim() || '';

  const blocks: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt) blocks.push(txt);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1]);
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt) blocks.push(`\n${'#'.repeat(level)} ${txt}\n`);
      return;
    }
    if (tag === 'p' || tag === 'blockquote') {
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt) blocks.push(tag === 'blockquote' ? `> ${txt}\n` : `${txt}\n`);
      return;
    }
    if (tag === 'li') {
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt) blocks.push(`- ${txt}`);
      return;
    }
    if (tag === 'pre' || tag === 'code') {
      const txt = (el.textContent || '').trim();
      if (txt) blocks.push(`\n\`\`\`\n${txt}\n\`\`\`\n`);
      return;
    }
    for (const child of Array.from(el.childNodes)) {
      walk(child);
    }
  };

  walk(body);
  return {
    title: firstHeading,
    markdown: cleanText(blocks.join('\n')),
  };
}

/**
 * 100% Client-Side EPUB Parser (Zero API, instant chapter extraction)
 */
export async function parseEpubFile(file: File, lang: Language): Promise<ParsedRichDocument> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const parser = new DOMParser();

  const containerXml = await zip.file('META-INF/container.xml')?.async('string');
  if (!containerXml) throw new Error('Invalid EPUB: missing container.xml');

  const containerDoc = parser.parseFromString(containerXml, 'application/xml');
  const opfPath = containerDoc.querySelector('rootfile')?.getAttribute('full-path');
  if (!opfPath) throw new Error('Invalid EPUB: missing rootfile path');

  const opfXml = await zip.file(opfPath)?.async('string');
  if (!opfXml) throw new Error('Invalid EPUB: missing OPF package');
  const opfDoc = parser.parseFromString(opfXml, 'application/xml');

  const titleMeta =
    opfDoc.getElementsByTagNameNS('*', 'title')[0]?.textContent?.trim() ||
    file.name.replace(/\.epub$/i, '');
  const authorMeta =
    opfDoc.getElementsByTagNameNS('*', 'creator')[0]?.textContent?.trim() || '';
  const dateMeta = opfDoc.getElementsByTagNameNS('*', 'date')[0]?.textContent?.trim();
  const publisherMeta =
    opfDoc.getElementsByTagNameNS('*', 'publisher')[0]?.textContent?.trim() || '';
  const isbnMeta =
    opfDoc.getElementsByTagNameNS('*', 'identifier')[0]?.textContent?.trim() || undefined;

  // Map manifest id -> href
  const manifestMap = new Map<string, string>();
  for (const item of Array.from(opfDoc.querySelectorAll('manifest > item'))) {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    if (id && href) manifestMap.set(id, resolveRelativePath(opfPath, href));
  }

  // Try to read NCX TOC titles if available
  const tocTitles = new Map<string, string>();
  const ncxHref = Array.from(opfDoc.querySelectorAll('manifest > item'))
    .find((i) => i.getAttribute('media-type') === 'application/x-dtbncx+xml')
    ?.getAttribute('href');
  if (ncxHref) {
    const ncxPath = resolveRelativePath(opfPath, ncxHref);
    const ncxXml = await zip.file(ncxPath)?.async('string');
    if (ncxXml) {
      const ncxDoc = parser.parseFromString(ncxXml, 'application/xml');
      for (const navPoint of Array.from(ncxDoc.querySelectorAll('navPoint'))) {
        const label = navPoint.querySelector('navLabel > text')?.textContent?.trim();
        const src = navPoint.querySelector('content')?.getAttribute('src');
        if (label && src) {
          tocTitles.set(resolveRelativePath(ncxPath, src), label);
        }
      }
    }
  }

  const spineIds = Array.from(opfDoc.querySelectorAll('spine > itemref'))
    .map((ref) => ref.getAttribute('idref'))
    .filter((id): id is string => Boolean(id));

  const chapters: ChapterItem[] = [];
  let sectionIdx = 1;

  for (const id of spineIds) {
    const href = manifestMap.get(id);
    if (!href) continue;
    const html = await zip.file(href)?.async('string');
    if (!html) continue;

    const { title: headingTitle, markdown } = htmlToMarkdown(html);
    const words = countWords(markdown);
    if (words < 15) continue; // skip empty cover/spacer XHTML files

    const title =
      tocTitles.get(href) ||
      headingTitle ||
      (lang === 'fa' ? `بخش ${sectionIdx}` : `Section ${sectionIdx}`);

    chapters.push({
      id: createChapterId(),
      title: title.slice(0, 95),
      startPage: sectionIdx,
      endPage: sectionIdx,
      source: 'bookmark',
      selected: true,
      markdownContent: `# ${title}\n\n${markdown}`,
      wordCount: words,
    });
    sectionIdx += 1;
  }

  return {
    chapters,
    pageCount: Math.max(1, chapters.length),
    unitLabel: 'section',
    citation: {
      title: titleMeta,
      author: authorMeta,
      year: extractYear(dateMeta),
      publisher: publisherMeta,
      isbn: isbnMeta,
    },
  };
}

/**
 * 100% Client-Side Word (.docx) Parser (splits automatically by Heading1/Heading2)
 */
export async function parseDocxFile(file: File, lang: Language): Promise<ParsedRichDocument> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const parser = new DOMParser();

  const docXml = await zip.file('word/document.xml')?.async('string');
  if (!docXml) throw new Error('Invalid DOCX: missing word/document.xml');

  const doc = parser.parseFromString(docXml, 'application/xml');

  // Extract core metadata if available
  let titleMeta = file.name.replace(/\.docx$/i, '');
  let authorMeta = '';
  let yearMeta = String(new Date().getFullYear());

  const coreXml = await zip.file('docProps/core.xml')?.async('string');
  if (coreXml) {
    const coreDoc = parser.parseFromString(coreXml, 'application/xml');
    const t = coreDoc.getElementsByTagNameNS('*', 'title')[0]?.textContent?.trim();
    const a = coreDoc.getElementsByTagNameNS('*', 'creator')[0]?.textContent?.trim();
    const d = coreDoc.getElementsByTagNameNS('*', 'created')[0]?.textContent?.trim();
    if (t) titleMeta = t;
    if (a) authorMeta = a;
    if (d) yearMeta = extractYear(d);
  }

  const paragraphs = Array.from(doc.getElementsByTagNameNS('*', 'p'));
  const sections: Array<{ title: string; lines: string[] }> = [];
  let current: { title: string; lines: string[] } = {
    title: lang === 'fa' ? 'مقدمه و آغاز سند' : 'Introduction',
    lines: [],
  };

  for (const p of paragraphs) {
    const pStyle =
      p.getElementsByTagNameNS('*', 'pStyle')[0]?.getAttribute('w:val') ||
      p.getElementsByTagNameNS('*', 'pStyle')[0]?.getAttribute('val') ||
      '';
    const textRuns = Array.from(p.getElementsByTagNameNS('*', 't'))
      .map((t) => t.textContent || '')
      .join('');
    const line = textRuns.replace(/\s+/g, ' ').trim();
    if (!line) continue;

    const isMajorHeading = /^(Heading1|Heading2|Title|عنوان|1|2)$/i.test(pStyle) || /^Heading\s*[12]$/i.test(pStyle);

    if (isMajorHeading && line.length <= 120) {
      if (current.lines.length > 0) {
        sections.push(current);
      }
      current = { title: line, lines: [`# ${line}`] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.length > 0) {
    sections.push(current);
  }

  // If document has no headings at all, chunk cleanly by ~1500 words per section
  let finalSections = sections;
  if (sections.length === 1 && countWords(sections[0].lines.join(' ')) > 2200) {
    finalSections = [];
    const allLines = sections[0].lines;
    let bucket: string[] = [];
    let bucketWords = 0;
    let part = 1;
    for (const l of allLines) {
      const w = countWords(l);
      if (bucketWords + w > 1600 && bucket.length > 0) {
        finalSections.push({
          title: lang === 'fa' ? `بخش ${part}` : `Section ${part}`,
          lines: bucket,
        });
        part += 1;
        bucket = [];
        bucketWords = 0;
      }
      bucket.push(l);
      bucketWords += w;
    }
    if (bucket.length > 0) {
      finalSections.push({
        title: lang === 'fa' ? `بخش ${part}` : `Section ${part}`,
        lines: bucket,
      });
    }
  }

  const chapters: ChapterItem[] = finalSections.map((sec, idx) => {
    const md = cleanText(sec.lines.join('\n\n'));
    return {
      id: createChapterId(),
      title: sec.title.slice(0, 95),
      startPage: idx + 1,
      endPage: idx + 1,
      source: 'bookmark',
      selected: true,
      markdownContent: md,
      wordCount: countWords(md),
    };
  });

  return {
    chapters,
    pageCount: Math.max(1, chapters.length),
    unitLabel: 'section',
    citation: {
      title: titleMeta,
      author: authorMeta,
      year: yearMeta,
      publisher: '',
    },
  };
}

/**
 * 100% Client-Side PowerPoint (.pptx) Parser
 * Extracts slide titles, bullet text, and speaker notes, grouping slides cleanly.
 */
export async function parsePptxFile(file: File, lang: Language): Promise<ParsedRichDocument> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const parser = new DOMParser();

  let titleMeta = file.name.replace(/\.pptx$/i, '');
  let authorMeta = '';
  let yearMeta = String(new Date().getFullYear());

  const coreXml = await zip.file('docProps/core.xml')?.async('string');
  if (coreXml) {
    const coreDoc = parser.parseFromString(coreXml, 'application/xml');
    const t = coreDoc.getElementsByTagNameNS('*', 'title')[0]?.textContent?.trim();
    const a = coreDoc.getElementsByTagNameNS('*', 'creator')[0]?.textContent?.trim();
    const d = coreDoc.getElementsByTagNameNS('*', 'created')[0]?.textContent?.trim();
    if (t) titleMeta = t;
    if (a) authorMeta = a;
    if (d) yearMeta = extractYear(d);
  }

  const slidePaths = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
      const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
      return na - nb;
    });

  if (slidePaths.length === 0) throw new Error('Invalid PPTX: no slides found');

  const slideEntries: Array<{ num: number; title: string; markdown: string }> = [];

  for (let i = 0; i < slidePaths.length; i++) {
    const slideXml = await zip.file(slidePaths[i])?.async('string');
    if (!slideXml) continue;
    const sDoc = parser.parseFromString(slideXml, 'application/xml');
    const paragraphs = Array.from(sDoc.getElementsByTagNameNS('*', 'p'))
      .map((p) =>
        Array.from(p.getElementsByTagNameNS('*', 't'))
          .map((t) => t.textContent || '')
          .join('')
          .replace(/\s+/g, ' ')
          .trim()
      )
      .filter(Boolean);

    const slideNum = i + 1;
    const slideTitle = paragraphs[0] || (lang === 'fa' ? `اسلاید ${slideNum}` : `Slide ${slideNum}`);
    const bodyLines = paragraphs.slice(1).map((line) => `- ${line}`);

    // Also include speaker notes if present
    const notesXml = await zip.file(`ppt/notesSlides/notesSlide${slideNum}.xml`)?.async('string');
    let notesText = '';
    if (notesXml) {
      const nDoc = parser.parseFromString(notesXml, 'application/xml');
      notesText = Array.from(nDoc.getElementsByTagNameNS('*', 't'))
        .map((t) => t.textContent || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    const mdParts = [`## ${lang === 'fa' ? 'اسلاید' : 'Slide'} ${slideNum}: ${slideTitle}`];
    if (bodyLines.length > 0) mdParts.push(bodyLines.join('\n'));
    if (notesText) mdParts.push(`> **Notes:** ${notesText}`);

    slideEntries.push({
      num: slideNum,
      title: slideTitle,
      markdown: mdParts.join('\n\n'),
    });
  }

  // Group slides into logical study chunks (10 slides per module for decks > 15 slides)
  const chunkSize = slideEntries.length <= 15 ? slideEntries.length : 10;
  const chapters: ChapterItem[] = [];
  let groupNum = 1;

  for (let start = 0; start < slideEntries.length; start += chunkSize) {
    const slice = slideEntries.slice(start, start + chunkSize);
    const firstSlide = slice[0];
    const lastSlide = slice[slice.length - 1];
    const md = slice.map((s) => s.markdown).join('\n\n---\n\n');
    const cleanLead = firstSlide.title.slice(0, 55);
    const title =
      lang === 'fa'
        ? `بخش ${groupNum}: ${cleanLead} (اسلاید ${firstSlide.num} تا ${lastSlide.num})`
        : `Module ${groupNum}: ${cleanLead} (Slides ${firstSlide.num}-${lastSlide.num})`;

    chapters.push({
      id: createChapterId(),
      title,
      startPage: firstSlide.num,
      endPage: lastSlide.num,
      source: 'bookmark',
      selected: true,
      markdownContent: `# ${title}\n\n${md}`,
      wordCount: countWords(md),
    });
    groupNum += 1;
  }

  return {
    chapters,
    pageCount: slideEntries.length,
    unitLabel: 'slide',
    citation: {
      title: titleMeta,
      author: authorMeta,
      year: yearMeta,
      publisher: '',
    },
  };
}
