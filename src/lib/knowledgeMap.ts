import type { ChapterItem, DocumentCitation, Language } from '../types';

const STOPWORDS = new Set([
  // English common stopwords
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'were', 'have', 'has', 'had',
  'not', 'but', 'you', 'your', 'can', 'will', 'all', 'one', 'two', 'more', 'other', 'into', 'out',
  'about', 'also', 'such', 'than', 'then', 'when', 'where', 'which', 'while', 'their', 'there',
  'these', 'those', 'they', 'them', 'been', 'being', 'between', 'through', 'during', 'before',
  'after', 'above', 'below', 'each', 'most', 'some', 'many', 'much', 'only', 'very', 'just',
  'should', 'could', 'would', 'may', 'might', 'must', 'chapter', 'section', 'page', 'slide',
  'figure', 'table', 'notes', 'using', 'used', 'based', 'over', 'under', 'both', 'how', 'what',
  // Persian common stopwords
  'های', 'برای', 'این', 'است', 'که', 'در', 'به', 'از', 'را', 'با', 'آن', 'یک', 'شود', 'شده',
  'می', 'های', 'ها', 'نیز', 'اما', 'اگر', 'هم', 'تا', 'بر', 'یا', 'پس', 'هر', 'خود', 'بود',
  'باید', 'دارد', 'کند', 'کنند', 'کرد', 'کردن', 'مورد', 'بخش', 'فصل', 'صفحه', 'کتاب', 'اسلاید',
  'توسط', 'بین', 'روی', 'زیر', 'چون', 'زیرا', 'ولی', 'حتی', 'فقط', 'همه', 'بسیار', 'دیگر',
  'همان', 'همین', 'چند', 'چنین', 'طریق', 'عنوان', 'صورت', 'حالت', 'نظر', 'باعث', 'انجام',
]);

export function formatCitations(c: DocumentCitation) {
  const title = c.title.trim() || 'Untitled Document';
  const author = c.author.trim() || 'Unknown Author';
  const year = c.year.trim() || String(new Date().getFullYear());
  const publisher = c.publisher.trim();

  const pubSuffix = publisher ? ` ${publisher}.` : '';
  const apa = `${author} (${year}). *${title}*.${pubSuffix}`;
  const ieee = `${author}, *${title}*.${publisher ? ` ${publisher},` : ''} ${year}.`;
  const chicago = `${author}. ${year}. *${title}*.${pubSuffix}`;

  const citeKey =
    (author.split(/\s+/)[0] || 'ref').replace(/[^a-zA-Z0-9]/g, '').toLowerCase() + year;
  const bibtex = [
    `@book{${citeKey},`,
    `  author    = {${author}},`,
    `  title     = {${title}},`,
    `  year      = {${year}},`,
    ...(publisher ? [`  publisher = {${publisher}},`] : []),
    ...(c.isbn ? [`  isbn      = {${c.isbn}},`] : []),
    `}`,
  ].join('\n');

  return { apa, ieee, chicago, bibtex };
}

function extractTopKeywords(text: string, limit = 8): string[] {
  const freq = new Map<string, number>();
  const tokens = text
    .toLowerCase()
    .replace(/[`#*>\[\]().,:;!?"'«»؛،؟\-–—/\\|0-9۰-۹]+/g, ' ')
    .split(/\s+/);

  for (const tok of tokens) {
    if (tok.length < 3 || STOPWORDS.has(tok)) continue;
    freq.set(tok, (freq.get(tok) || 0) + 1);
  }

  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

export interface ChapterExportDescriptor {
  chapter: ChapterItem;
  fileName: string;
  markdownText: string;
}

/**
 * Generates a 100% local, zero-API Master Map & Cross-Chapter Relationship Markdown file
 * designed both for NotebookLM context grounding and for external AI agents (Obsidian/Claude/Antigravity).
 */
export function buildMasterMapMarkdown(params: {
  bookTitle: string;
  citation: DocumentCitation;
  items: ChapterExportDescriptor[];
  lang: Language;
}): string {
  const { bookTitle, citation, items, lang } = params;
  const isFa = lang === 'fa';
  const cites = formatCitations(citation);

  const keywordSets = items.map((item) => {
    const kws = extractTopKeywords(`${item.chapter.title} ${item.markdownText}`, 10);
    return { item, keywords: kws, kwSet: new Set(kws) };
  });

  const totalWords = items.reduce((s, x) => s + (x.chapter.wordCount || x.markdownText.split(/\s+/).length), 0);
  const totalMinutes = Math.max(1, Math.round(totalWords / 210));

  const lines: string[] = [
    `# ${isFa ? 'نقشه جامع و ارتباط بخش‌ها' : 'Master Knowledge Map & Section Relationships'}: ${bookTitle}`,
    '',
    isFa
      ? '> این فایل به‌صورت خودکار و محلی توسط **Notebook Assistant** ساخته شده است. تیک این فایل را همیشه در NotebookLM روشن نگه دارید (یا در پوشه ایجنت‌های هوش مصنوعی خود قرار دهید) تا مدل جایگاه و ارتباط هر فصل را در کل اثر بداند.'
      : '> Generated 100% locally by **Notebook Assistant**. Keep this file checked alongside any chapter in NotebookLM (or in your AI agent workspace) so the model understands how every section connects.',
    '',
    `## ${isFa ? 'مشخصات و استناد (Citation)' : 'Document Metadata & Citation'}`,
    `- **${isFa ? 'عنوان' : 'Title'}:** ${citation.title || bookTitle}`,
    ...(citation.author ? [`- **${isFa ? 'نویسنده' : 'Author'}:** ${citation.author}`] : []),
    `- **${isFa ? 'سال' : 'Year'}:** ${citation.year}`,
    `- **${isFa ? 'تعداد بخش‌ها' : 'Sections'}:** ${items.length}`,
    `- **${isFa ? 'تخمین زمان مطالعه کل' : 'Estimated Total Reading Time'}:** ~${totalMinutes} ${isFa ? 'دقیقه' : 'min'} (${totalWords.toLocaleString()} ${isFa ? 'کلمه' : 'words'})`,
    '',
    `**APA:** ${cites.apa}`,
    '',
    `## ${isFa ? 'فهرست بخش‌ها و کلیدواژه‌های محوری' : 'Section Index & Core Concepts'}`,
    '',
    isFa
      ? '| # | نام فایل | عنوان بخش | محدوده | زمان مطالعه | کلیدواژه‌های کلیدی |'
      : '| # | File | Section Title | Range | Est. Read | Key Concepts |',
    '|---:|---|---|---|---:|---|',
  ];

  keywordSets.forEach(({ item, keywords }, idx) => {
    const words = item.chapter.wordCount || item.markdownText.split(/\s+/).length;
    const mins = Math.max(1, Math.round(words / 210));
    const range =
      item.chapter.startPage === item.chapter.endPage
        ? `${item.chapter.startPage}`
        : `${item.chapter.startPage}–${item.chapter.endPage}`;
    lines.push(
      `| ${idx + 1} | \`${item.fileName}\` | ${item.chapter.title.replace(/\|/g, '-')} | ${range} | ~${mins}m | ${keywords.slice(0, 5).join(', ')} |`
    );
  });

  // Compute local cross-chapter concept overlaps
  const links: Array<{ fromIdx: number; toIdx: number; shared: string[] }> = [];
  for (let i = 0; i < keywordSets.length; i++) {
    for (let j = i + 1; j < keywordSets.length; j++) {
      const shared = keywordSets[i].keywords.filter((w) => keywordSets[j].kwSet.has(w));
      if (shared.length >= 2) {
        links.push({ fromIdx: i, toIdx: j, shared: shared.slice(0, 4) });
      }
    }
  }

  lines.push('', `## ${isFa ? 'ارتباط معنایی بین بخش‌ها (برای پژوهشگران و ایجنت‌ها)' : 'Cross-Section Concept Relationships (For Researchers & AI Agents)'}`, '');

  if (links.length === 0) {
    lines.push(
      isFa
        ? '- بخش‌ها به ترتیب منطقی کتاب از بخش ۱ تا پایان به هم پیوسته‌اند.'
        : '- Sections follow a linear sequential progression from Section 1 to the end.'
    );
  } else {
    for (const link of links.slice(0, 24)) {
      const a = items[link.fromIdx];
      const b = items[link.toIdx];
      lines.push(
        `- **${a.chapter.title}** (\`${a.fileName}\`) ↔ **${b.chapter.title}** (\`${b.fileName}\`) — ${
          isFa ? 'مفاهیم مشترک:' : 'Shared concepts:'
        } \`${link.shared.join('`, `')}\``
      );
    }
  }

  // Add a clean Mermaid relationship diagram for agents & Obsidian
  if (items.length >= 2 && items.length <= 30) {
    lines.push('', `## ${isFa ? 'نمودار ساختار و پیوندها (Mermaid)' : 'Structure & Relationship Graph (Mermaid)'}`, '', '```mermaid', 'flowchart LR');
    items.forEach((it, idx) => {
      const label = it.chapter.title.replace(/["[\]]/g, '').slice(0, 34);
      lines.push(`  S${idx + 1}["${idx + 1}. ${label}"]`);
    });
    for (let i = 0; i < items.length - 1; i++) {
      lines.push(`  S${i + 1} --> S${i + 2}`);
    }
    for (const link of links.slice(0, 12)) {
      if (link.toIdx - link.fromIdx > 1) {
        lines.push(`  S${link.fromIdx + 1} -. "${link.shared[0]}" .- S${link.toIdx + 1}`);
      }
    }
    lines.push('```', '');
  }

  return lines.join('\n');
}
