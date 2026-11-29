import type { AiProvider, AiUsageReport, ChapterItem, GeminiModel, RemoteGeminiModel } from '../types';
import { createChapterId, type GeminiBookContext } from './pdfAnalyzer';

export type GeminiSplitMode = 'ai-chapters' | 'ai-topics';

export const DEFAULT_MODELS: Record<AiProvider, string> = {
  gemini: 'gemini-3.8-flash',
  groq: 'llama-3.3-70b-versatile',
  openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
};

export const DEFAULT_GEMINI_MODEL = DEFAULT_MODELS.gemini;

interface GeminiRawChapter {
  title: string;
  startPage: number;
  endPage: number;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 45000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out (45s). Please try a faster model or check your connection/VPN.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchAvailableGeminiModels(apiKey: string): Promise<RemoteGeminiModel[]> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return [];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    trimmedKey
  )}&pageSize=100`;

  try {
    const response = await fetchWithTimeout(endpoint, {}, 15000);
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
  } catch {
    return [];
  }
}

export async function testAiConnection(params: {
  provider: AiProvider;
  apiKey: string;
  model: GeminiModel;
}): Promise<{ ok: boolean; error?: string }> {
  const { provider, apiKey, model } = params;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return { ok: false, error: 'Empty API key' };

  try {
    if (provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;
      const response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
            generationConfig: { maxOutputTokens: 16 },
          }),
        },
        20000
      );
      if (!response.ok) {
        return { ok: false, error: await extractErrorMessage(response) };
      }
      return { ok: true };
    }

    // OpenAI-compatible providers: Groq & OpenRouter
    const baseUrl =
      provider === 'groq'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://openrouter.ai/api/v1/chat/completions';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${trimmedKey}`,
    };
    if (provider === 'openrouter') {
      headers['HTTP-Referer'] = window.location.origin;
      headers['X-Title'] = 'NotebookLM Book Splitter';
    }

    const response = await fetchWithTimeout(
      baseUrl,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: 'Reply with OK' }],
          max_tokens: 16,
        }),
      },
      20000
    );

    if (!response.ok) {
      return { ok: false, error: await extractErrorMessage(response) };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function extractErrorMessage(response: Response): Promise<string> {
  const errBody = await response.text().catch(() => '');
  let message = `HTTP ${response.status}`;
  try {
    const parsed = JSON.parse(errBody);
    if (parsed?.error?.message) message = parsed.error.message;
  } catch {
    if (errBody) message = errBody.slice(0, 200);
  }
  return message;
}

function buildSystemPrompt(totalPages: number, mode: GeminiSplitMode): string {
  const isTopics = mode === 'ai-topics';
  return `${
    isTopics
      ? `You are an expert academic librarian preparing a PDF book (${totalPages} PDF pages) for deep, paced study in Google NotebookLM. Divide the book into logical STUDY TOPICS / MODULES (ideally 15–35 pages each, max 45 pages).`
      : `You are an expert academic librarian extracting the exact chapter structure of a PDF book (${totalPages} PDF pages) for Google NotebookLM.`
  }
Rules:
1. Give every section a clear, descriptive, human-readable title in the SAME language as the book (e.g., "فصل ۱: مقدمه‌ای بر روش تحقیق" or "Chapter 1: Research Foundations"). NEVER use bare numbers like "1" or "2" as titles!
2. CRITICAL: Return ACTUAL 1-based PDF page numbers (matching the [PDF Page N] markers), NOT printed book page numbers. Calculate the offset between printed TOC numbers and [PDF Page N] carefully.
3. startPage and endPage must be integers in [1, ${totalPages}], sorted ascending, non-overlapping.
4. Keep total sections <= 48.
5. Return ONLY valid JSON matching: {"chapters":[{"title":"...","startPage":1,"endPage":20}]}`;
}

function buildCompactTextPayload(context: GeminiBookContext, mode: GeminiSplitMode): string {
  const isTopics = mode === 'ai-topics';
  return `Total PDF pages: ${context.totalPages}

=== FIRST PAGES (FRONT MATTER & TABLE OF CONTENTS) ===
${context.tocText.slice(0, 14000)}

=== SAMPLED PAGE HEADERS FOR PAGE-OFFSET CALIBRATION ===
${context.pageHeadingsSample.slice(0, 9000)}

Extract the clean JSON list of ${
    isTopics ? 'study topics/modules' : 'chapters'
  } with descriptive titles (never bare numbers) and exact 1-based PDF startPage & endPage.`;
}

function parseChaptersJson(rawText: string, totalPages: number, mode: GeminiSplitMode): ChapterItem[] {
  let parsed: { chapters?: GeminiRawChapter[] };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Could not parse JSON returned by the AI model.');
    parsed = JSON.parse(jsonMatch[0]);
  }

  const rawChapters = Array.isArray(parsed.chapters) ? parsed.chapters : [];
  if (rawChapters.length === 0) {
    throw new Error('The AI model did not return any chapters.');
  }

  return rawChapters
    .map((ch, idx) => {
      const start = Math.max(1, Math.min(totalPages, Math.round(Number(ch.startPage) || 1)));
      const end = Math.max(start, Math.min(totalPages, Math.round(Number(ch.endPage) || start)));
      let title = String(ch.title || '').replace(/\s+/g, ' ').trim();
      if (!title || /^\d+$/.test(title)) {
        title = `Section ${idx + 1}`;
      }
      return {
        id: createChapterId(),
        title,
        startPage: start,
        endPage: end,
        source: mode,
        selected: true,
      };
    })
    .sort((a, b) => a.startPage - b.startPage);
}

export interface AiDetectionResult {
  chapters: ChapterItem[];
  usage: AiUsageReport;
}

export async function detectChaptersWithAi(params: {
  provider: AiProvider;
  apiKey: string;
  model: GeminiModel;
  mode: GeminiSplitMode;
  context: GeminiBookContext;
}): Promise<AiDetectionResult> {
  const { provider, apiKey, model, mode, context } = params;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Missing API key.');
  }

  const startedAt = performance.now();
  const systemInstruction = buildSystemPrompt(context.totalPages, mode);

  if (provider === 'gemini') {
    const parts: Array<Record<string, unknown>> = [];

    if (context.isLikelyScanned && context.tocImagesBase64.length > 0) {
      parts.push({
        text: `This PDF appears to be scanned. Below are the first ${context.tocImagesBase64.length} pages (labeled by actual 1-based PDF page number). Total PDF pages: ${context.totalPages}. Read the Table of Contents and return the JSON list of chapters with descriptive titles.`,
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
      parts.push({ text: buildCompactTextPayload(context, mode) });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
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
    });

    // Retry once automatically on transient 503 / 429 errors
    let response: Response | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        },
        45000
      );
      if (response.ok || (response.status !== 503 && response.status !== 429)) {
        break;
      }
      await new Promise((r) => setTimeout(r, 1500));
    }

    if (!response || !response.ok) {
      const msg = response ? await extractErrorMessage(response) : 'No response';
      throw new Error(msg);
    }

    const data = await response.json();
    const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Empty response from Gemini. Please try again or switch model.');
    }

    const chapters = parseChaptersJson(rawText, context.totalPages, mode);
    const meta = data?.usageMetadata || {};
    const inputTokens = Number(meta.promptTokenCount) || 0;
    const outputTokens = Number(meta.candidatesTokenCount) || 0;
    const totalTokens = Number(meta.totalTokenCount) || inputTokens + outputTokens;

    return {
      chapters,
      usage: {
        provider,
        model,
        inputTokens,
        outputTokens,
        totalTokens,
        durationMs: Math.round(performance.now() - startedAt),
        chaptersFound: chapters.length,
        timestamp: Date.now(),
      },
    };
  }

  // OpenAI-compatible open-source providers (Groq / OpenRouter)
  if (context.isLikelyScanned) {
    throw new Error(
      'This PDF is scanned (image-only). Please use Google Gemini (multimodal Vision) or run OCR first.'
    );
  }

  const baseUrl =
    provider === 'groq'
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${trimmedKey}`,
  };
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'NotebookLM Book Splitter';
  }

  const response = await fetchWithTimeout(
    baseUrl,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: buildCompactTextPayload(context, mode) },
        ],
      }),
    },
    45000
  );

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }

  const data = await response.json();
  const rawText: string | undefined = data?.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error('Empty response from model.');
  }

  const chapters = parseChaptersJson(rawText, context.totalPages, mode);
  const usageObj = data?.usage || {};
  const inputTokens = Number(usageObj.prompt_tokens) || 0;
  const outputTokens = Number(usageObj.completion_tokens) || 0;
  const totalTokens = Number(usageObj.total_tokens) || inputTokens + outputTokens;

  return {
    chapters,
    usage: {
      provider,
      model,
      inputTokens,
      outputTokens,
      totalTokens,
      durationMs: Math.round(performance.now() - startedAt),
      chaptersFound: chapters.length,
      timestamp: Date.now(),
    },
  };
}
