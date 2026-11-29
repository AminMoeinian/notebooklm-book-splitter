import type { ChapterItem, GeminiModel, RemoteGeminiModel } from '../types';
import { createChapterId, type GeminiBookContext } from './pdfAnalyzer';

export type GeminiSplitMode = 'ai-chapters' | 'ai-topics';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

export async function fetchAvailableGeminiModels(apiKey: string): Promise<RemoteGeminiModel[]> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return [];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    trimmedKey
  )}&pageSize=100`;

  const response = await fetch(endpoint);
  if (!response.ok) return [];

  const data = (await response.json()) as {
    models?: Array<{
      name?: string;
      displayName?: string;
      supportedGenerationMethods?: string[];
    }>;
  };

  if (!Array.isArray(data.models)) return [];

  return data.models
    .filter((m) => {
      const name = (m.name || '').toLowerCase();
      const methods = m.supportedGenerationMethods || [];
      return (
        name.includes('gemini') &&
        !name.includes('embedding') &&
        !name.includes('imagen') &&
        !name.includes('veo') &&
        !name.includes('tts') &&
        methods.includes('generateContent')
      );
    })
    .map((m) => {
      const id = (m.name || '').replace(/^models\//, '');
      return {
        id,
        displayName: m.displayName || id,
      };
    })
    .sort((a, b) => b.id.localeCompare(a.id));
}

export async function testGeminiConnection(
  apiKey: string,
  model: GeminiModel
): Promise<{ ok: boolean; error?: string }> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return { ok: false, error: 'Empty API key' };

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
        generationConfig: { maxOutputTokens: 8 },
      }),
    });
    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      let message = `HTTP ${response.status}`;
      try {
        const parsed = JSON.parse(errBody);
        if (parsed?.error?.message) message = parsed.error.message;
      } catch {
        if (errBody) message = errBody.slice(0, 160);
      }
      return { ok: false, error: message };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

interface GeminiRawChapter {
  title: string;
  startPage: number;
  endPage: number;
}

export async function detectChaptersWithGemini(params: {
  apiKey: string;
  model: GeminiModel;
  mode: GeminiSplitMode;
  context: GeminiBookContext;
}): Promise<ChapterItem[]> {
  const { apiKey, model, mode, context } = params;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Missing Gemini API key.');
  }

  const isTopics = mode === 'ai-topics';
  const systemInstruction = isTopics
    ? `You are an expert academic librarian preparing a long PDF book for gradual, deep study in Google NotebookLM.
Your goal is to divide the book (total PDF pages: ${context.totalPages}) into logical, self-contained STUDY TOPICS / MODULES.
Rules:
1. Each section should ideally be 15 to 35 PDF pages long (try not to exceed 45 pages; if a chapter is very long, split it into sub-topics like "Chapter 3 (Part 1): ..." and "Chapter 3 (Part 2): ...").
2. Keep the original language of the book for chapter/topic titles (Persian for Persian books, English for English books).
3. CRITICAL: Return ACTUAL 1-based PDF page numbers (matching the [PDF Page N] markers), NOT printed book page numbers. Calculate the page offset between printed page numbers in the Table of Contents and the actual [PDF Page N] markers carefully!
4. Ensure startPage and endPage are integers within [1, ${context.totalPages}], sorted in ascending order, with no overlaps, and covering the main content of the book.
5. Keep total sections <= 48 so they fit comfortably in a single free NotebookLM notebook.`
    : `You are an expert academic librarian extracting the exact chapter structure of a PDF book (total PDF pages: ${context.totalPages}) for Google NotebookLM.
Rules:
1. Identify every major chapter (plus Preface/Introduction or Appendices if clearly present).
2. Keep the original language of the book for chapter titles (Persian for Persian books, English for English books).
3. CRITICAL: Return ACTUAL 1-based PDF page numbers (matching the [PDF Page N] markers), NOT printed book page numbers. Calculate the exact page offset between printed page numbers in the Table of Contents and the actual [PDF Page N] markers!
4. Ensure startPage and endPage are integers within [1, ${context.totalPages}], sorted in ascending order, with no overlaps.
5. Keep total sections <= 48.`;

  const parts: Array<Record<string, unknown>> = [];

  if (context.isLikelyScanned && context.tocImagesBase64.length > 0) {
    parts.push({
      text: `This PDF appears to be scanned. Below are the first ${context.tocImagesBase64.length} pages of the PDF (labeled by their actual 1-based PDF page number). The book has ${context.totalPages} total PDF pages. Read the Table of Contents from these images, estimate the offset between printed page 1 and PDF page numbers, and return the chapters JSON.`,
    });
    for (const img of context.tocImagesBase64) {
      parts.push({ text: `[PDF Page ${img.pageNumber}]` });
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: img.base64,
        },
      });
    }
  } else {
    parts.push({
      text: `Total PDF pages: ${context.totalPages}

=== FIRST PAGES (FRONT MATTER & TABLE OF CONTENTS) ===
${context.tocText}

=== SAMPLED PAGE HEADERS ACROSS THE BOOK (FOR PAGE OFFSET CALIBRATION) ===
${context.pageHeadingsSample.slice(0, 45000)}

Extract the clean list of ${isTopics ? 'study topics/modules' : 'chapters'} with their exact 1-based PDF startPage and endPage.`,
    });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            chapters: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  title: { type: 'STRING' },
                  startPage: { type: 'INTEGER' },
                  endPage: { type: 'INTEGER' },
                },
                required: ['title', 'startPage', 'endPage'],
              },
            },
          },
          required: ['chapters'],
        },
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    let message = `HTTP ${response.status}`;
    try {
      const parsed = JSON.parse(errBody);
      if (parsed?.error?.message) message = parsed.error.message;
    } catch {
      if (errBody) message = errBody.slice(0, 200);
    }
    throw new Error(message);
  }

  const data = await response.json();
  const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini.');
  }

  let parsed: { chapters?: GeminiRawChapter[] };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Could not parse JSON returned by Gemini.');
    parsed = JSON.parse(jsonMatch[0]);
  }

  const rawChapters = Array.isArray(parsed.chapters) ? parsed.chapters : [];
  if (rawChapters.length === 0) {
    throw new Error('Gemini did not find any chapters in the document.');
  }

  // Normalize, clamp to [1, totalPages], and sort
  const normalized: ChapterItem[] = rawChapters
    .map((ch) => {
      const start = Math.max(1, Math.min(context.totalPages, Math.round(Number(ch.startPage) || 1)));
      const end = Math.max(start, Math.min(context.totalPages, Math.round(Number(ch.endPage) || start)));
      return {
        id: createChapterId(),
        title: String(ch.title || 'Untitled').replace(/\s+/g, ' ').trim(),
        startPage: start,
        endPage: end,
        source: mode,
        selected: true,
      };
    })
    .sort((a, b) => a.startPage - b.startPage);

  return normalized;
}
