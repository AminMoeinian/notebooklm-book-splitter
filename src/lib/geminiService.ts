import type {
  AiProvider,
  AiUsageReport,
  ChapterItem,
  ProviderConfigMap,
  ProviderHealth,
  RemoteGeminiModel,
} from '../types';
import { createChapterId, type GeminiBookContext } from './pdfAnalyzer';

export type GeminiSplitMode = 'ai-chapters' | 'ai-topics';

export const ALL_PROVIDERS: AiProvider[] = [
  'groq',
  'cerebras',
  'gemini',
  'openrouter',
  'mistral',
  'custom',
];

export const DEFAULT_PROVIDER_CONFIGS: ProviderConfigMap = {
  groq: { apiKey: '', model: 'openai/gpt-oss-20b' },
  cerebras: { apiKey: '', model: 'llama-3.3-70b' },
  gemini: { apiKey: '', model: 'gemini-3.5-flash-lite' },
  openrouter: { apiKey: '', model: 'meta-llama/llama-3.3-70b-instruct:free' },
  mistral: { apiKey: '', model: 'mistral-small-latest' },
  custom: { apiKey: '', model: '', baseUrl: '' },
};

const OPENAI_ENDPOINTS: Partial<Record<AiProvider, string>> = {
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  cerebras: 'https://api.cerebras.ai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
  mistral: 'https://api.mistral.ai/v1/chat/completions',
};

const OPENAI_MODELS_ENDPOINTS: Partial<Record<AiProvider, string>> = {
  groq: 'https://api.groq.com/openai/v1/models',
  cerebras: 'https://api.cerebras.ai/v1/models',
  openrouter: 'https://openrouter.ai/api/v1/models',
  mistral: 'https://api.mistral.ai/v1/models',
};

interface RawChapter {
  title: string;
  startPage: number;
  endPage: number;
}

export class AiCancelledError extends Error {
  constructor() {
    super('Cancelled by user');
    this.name = 'AiCancelledError';
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 24000,
  externalSignal?: AbortSignal
): Promise<Response> {
  if (externalSignal?.aborted) {
    throw new AiCancelledError();
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (externalSignal?.aborted) {
      throw new AiCancelledError();
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`Timed out after ${Math.round(timeoutMs / 1000)}s`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

async function extractErrorMessage(response: Response): Promise<string> {
  const errBody = await response.text().catch(() => '');
  let message = `HTTP ${response.status}`;
  try {
    const parsed = JSON.parse(errBody);
    if (parsed?.error?.message) message = parsed.error.message;
    else if (parsed?.message) message = parsed.message;
  } catch {
    if (errBody) message = errBody.slice(0, 180);
  }
  return message;
}

export async function fetchAvailableGeminiModels(apiKey: string): Promise<RemoteGeminiModel[]> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return [];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    trimmedKey
  )}&pageSize=100`;

  const blockedTerms = [
    'embedding',
    'imagen',
    'veo',
    'tts',
    'audio',
    'image',
    'robotics',
    'computer',
    'research',
    'gemma',
    'aqa',
    'exp',
    'preview',
    'customtools',
    'learnlm',
    'nano',
    'live',
    'vision',
    '-001',
    '-002',
    '-latest',
    'thinking',
  ];

  try {
    const response = await fetchWithTimeout(endpoint, {}, 12000);
    if (!response.ok) return [];

    const data = (await response.json()) as {
      models?: Array<{
        name?: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }>;
    };

    if (!Array.isArray(data.models)) return [];

    const clean = data.models
      .filter((m) => {
        const id = (m.name || '').replace(/^models\//, '').toLowerCase();
        const methods = m.supportedGenerationMethods || [];
        return (
          id.startsWith('gemini-') &&
          methods.includes('generateContent') &&
          !blockedTerms.some((term) => id.includes(term))
        );
      })
      .map((m) => {
        const id = (m.name || '').replace(/^models\//, '');
        return { id, displayName: m.displayName || id };
      });

    // Prioritize gemini-3.5-flash-lite first, then other flash-lite / flash / pro models, max 8 clean items
    clean.sort((a, b) => {
      if (a.id === 'gemini-3.5-flash-lite') return -1;
      if (b.id === 'gemini-3.5-flash-lite') return 1;
      const aLite = a.id.includes('flash-lite') ? 1 : 0;
      const bLite = b.id.includes('flash-lite') ? 1 : 0;
      if (aLite !== bLite) return bLite - aLite;
      return b.id.localeCompare(a.id);
    });

    return clean.slice(0, 8);
  } catch {
    return [];
  }
}

export async function fetchAvailableProviderModels(
  provider: AiProvider,
  apiKey: string
): Promise<RemoteGeminiModel[]> {
  if (provider === 'gemini') return fetchAvailableGeminiModels(apiKey);
  if (provider === 'custom') return [];

  const modelsUrl = OPENAI_MODELS_ENDPOINTS[provider];
  const trimmedKey = apiKey.trim();
  if (!modelsUrl || !trimmedKey) return [];

  const blocked = [
    'whisper',
    'tts',
    'guard',
    'embed',
    'audio',
    'moderation',
    'ocr',
    'voxtral',
    'playai',
    'distil-whisper',
    'prompt-guard',
    'safeguard',
  ];

  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${trimmedKey}`,
    };
    const response = await fetchWithTimeout(modelsUrl, { headers }, 12000);
    if (!response.ok) return [];

    const data = (await response.json()) as {
      data?: Array<{ id?: string; name?: string }>;
    };
    if (!Array.isArray(data.data)) return [];

    let items = data.data
      .map((m) => ({ id: String(m.id || '').trim(), displayName: String(m.name || m.id || '').trim() }))
      .filter((m) => {
        if (!m.id) return false;
        const lower = m.id.toLowerCase();
        if (blocked.some((b) => lower.includes(b))) return false;
        if (provider === 'openrouter') return lower.endsWith(':free');
        return true;
      });

    // Rank best fast chat models first and keep the list compact (max 10)
    const priorityKeywords = ['gpt-oss-20b', 'qwen', 'gpt-oss-120b', 'llama-3.3', 'mistral-small'];
    items.sort((a, b) => {
      const aIdx = priorityKeywords.findIndex((k) => a.id.toLowerCase().includes(k));
      const bIdx = priorityKeywords.findIndex((k) => b.id.toLowerCase().includes(k));
      if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
      if (aIdx !== -1) return -1;
      if (bIdx !== -1) return 1;
      return a.id.localeCompare(b.id);
    });

    items = items.slice(0, 10);
    return items;
  } catch {
    return [];
  }
}

function resolveOpenAiEndpoint(provider: AiProvider, customBaseUrl?: string): string {
  if (provider === 'custom') {
    const base = (customBaseUrl || '').trim().replace(/\/+$/, '');
    if (!base) throw new Error('Custom Base URL is empty');
    return base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  }
  const url = OPENAI_ENDPOINTS[provider];
  if (!url) throw new Error(`Unsupported provider: ${provider}`);
  return url;
}

export async function checkProviderHealth(
  provider: AiProvider,
  cred: { apiKey: string; model: string; baseUrl?: string }
): Promise<ProviderHealth> {
  const startedAt = performance.now();
  const trimmedKey = cred.apiKey.trim();
  if (!trimmedKey && provider !== 'custom') {
    return { ok: false, error: 'Missing API key', checkedAt: Date.now() };
  }

  try {
    if (provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        cred.model
      )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;
      const testGenConfig: Record<string, unknown> = { maxOutputTokens: 64 };
      if (cred.model.includes('gemini-3')) {
        testGenConfig.thinkingConfig = { thinkingLevel: 'low' };
      }
      const response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'OK' }] }],
            generationConfig: testGenConfig,
          }),
        },
        15000
      );
      const latencyMs = Math.round(performance.now() - startedAt);
      if (!response.ok) {
        return {
          ok: false,
          latencyMs,
          error: await extractErrorMessage(response),
          checkedAt: Date.now(),
        };
      }
      return { ok: true, latencyMs, checkedAt: Date.now() };
    }

    const endpoint = resolveOpenAiEndpoint(provider, cred.baseUrl);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (trimmedKey) headers.Authorization = `Bearer ${trimmedKey}`;
    if (provider === 'openrouter') {
      headers['HTTP-Referer'] = window.location.origin;
      headers['X-Title'] = 'NotebookLM Book Splitter';
    }

    const response = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: cred.model,
          messages: [{ role: 'user', content: 'OK' }],
          max_tokens: 8,
        }),
      },
      15000
    );

    const latencyMs = Math.round(performance.now() - startedAt);
    const remainingRequests =
      response.headers.get('x-ratelimit-remaining-requests') ||
      response.headers.get('x-ratelimit-remaining-requests-day') ||
      undefined;
    const remainingTokens =
      response.headers.get('x-ratelimit-remaining-tokens') ||
      response.headers.get('x-ratelimit-remaining-tokens-minute') ||
      undefined;

    if (!response.ok) {
      return {
        ok: false,
        latencyMs,
        remainingRequests,
        remainingTokens,
        error: await extractErrorMessage(response),
        checkedAt: Date.now(),
      };
    }

    return {
      ok: true,
      latencyMs,
      remainingRequests,
      remainingTokens,
      checkedAt: Date.now(),
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - startedAt),
      error: err instanceof Error ? err.message : String(err),
      checkedAt: Date.now(),
    };
  }
}

function buildSystemPrompt(totalPages: number, mode: GeminiSplitMode): string {
  const isTopics = mode === 'ai-topics';
  return `${
    isTopics
      ? `You are an expert academic librarian preparing a PDF book (${totalPages} PDF pages) for deep, paced study in Google NotebookLM. Divide the book into logical STUDY TOPICS / MODULES (ideally 15–35 pages each, max 45 pages).`
      : `You are an expert academic librarian extracting the exact chapter structure of a PDF book (${totalPages} PDF pages) for Google NotebookLM.`
  }
Rules:
1. Give every section a clear, descriptive, human-readable title in the SAME language as the book (e.g., "فصل ۱: مقدمه‌ای بر روش تحقیق" or "Chapter 1: Research Foundations"). NEVER return bare numbers like "1" or "2".
2. CRITICAL: Return ACTUAL 1-based PDF page numbers matching the [PDF Page N] markers, NOT printed book page numbers.
3. startPage and endPage must be integers in [1, ${totalPages}], sorted ascending, non-overlapping.
4. Keep total sections <= 48.
5. Return ONLY valid JSON: {"chapters":[{"title":"...","startPage":1,"endPage":20}]}`;
}

function buildCompactTextPayload(context: GeminiBookContext, mode: GeminiSplitMode): string {
  const isTopics = mode === 'ai-topics';
  return `Total PDF pages: ${context.totalPages}

=== FIRST PAGES (FRONT MATTER & TABLE OF CONTENTS) ===
${context.tocText.slice(0, 6500)}

=== SAMPLED PAGE HEADERS FOR PAGE-OFFSET CALIBRATION ===
${context.pageHeadingsSample.slice(0, 3500)}

Extract the clean JSON list of ${
    isTopics ? 'study topics/modules' : 'chapters'
  } with descriptive titles and exact 1-based PDF startPage & endPage.`;
}

function parseChaptersJson(rawText: string, totalPages: number, mode: GeminiSplitMode): ChapterItem[] {
  const cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: { chapters?: RawChapter[] };
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Could not parse JSON returned by the model.');
    parsed = JSON.parse(jsonMatch[0]);
  }

  const rawChapters = Array.isArray(parsed.chapters) ? parsed.chapters : [];
  if (rawChapters.length === 0) {
    throw new Error('Model returned an empty chapter list.');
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

async function runSingleProvider(params: {
  provider: AiProvider;
  cred: { apiKey: string; model: string; baseUrl?: string };
  mode: GeminiSplitMode;
  context: GeminiBookContext;
  timeoutMs?: number;
  signal?: AbortSignal;
}): Promise<{
  chapters: ChapterItem[];
  actualModel: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}> {
  const { provider, cred, mode, context, timeoutMs, signal } = params;
  const trimmedKey = cred.apiKey.trim();
  const systemInstruction = buildSystemPrompt(context.totalPages, mode);

  if (provider === 'gemini') {
    const parts: Array<Record<string, unknown>> = [];
    if (context.isLikelyScanned && context.tocImagesBase64.length > 0) {
      parts.push({
        text: `This PDF appears to be scanned. Below are the first ${context.tocImagesBase64.length} pages (labeled by actual 1-based PDF page number). Total PDF pages: ${context.totalPages}. Read the Table of Contents and return the JSON list of chapters with descriptive titles.`,
      });
      for (const img of context.tocImagesBase64) {
        parts.push({ text: `[PDF Page ${img.pageNumber}]` });
        parts.push({ inlineData: { mimeType: 'image/jpeg', data: img.base64 } });
      }
    } else {
      parts.push({ text: buildCompactTextPayload(context, mode) });
    }

    const callGeminiModel = (targetModel: string) => {
      const generationConfig: Record<string, unknown> = {
        temperature: 0.1,
        maxOutputTokens: 8192,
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
      };
      if (targetModel.includes('gemini-3')) {
        generationConfig.thinkingConfig = { thinkingLevel: 'low' };
      }

      return fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          targetModel
        )}:generateContent?key=${encodeURIComponent(trimmedKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts }],
            generationConfig,
          }),
        },
        timeoutMs ?? 60000,
        signal
      );
    };

    let usedModel = cred.model;
    let response = await callGeminiModel(usedModel);

    // If model is 404 (unsupported) or 503/429 (high demand / rate limit), try up to 2 alternative live Gemini models
    if (response.status === 404 || response.status === 503 || response.status === 429) {
      const liveModels = await fetchAvailableGeminiModels(trimmedKey);
      const others = liveModels.filter((m) => m.id !== usedModel);
      const rankedCandidates = [
        ...others.filter((m) => m.id.includes('flash')),
        ...others.filter((m) => !m.id.includes('flash') && m.id.includes('pro')),
        ...others.filter((m) => !m.id.includes('flash') && !m.id.includes('pro')),
      ].slice(0, 2);

      for (const candidate of rankedCandidates) {
        usedModel = candidate.id;
        response = await callGeminiModel(usedModel);
        if (response.ok) break;
      }
    }

    if (!response.ok) {
      throw new Error(await extractErrorMessage(response));
    }

    const data = await response.json();
    const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error('Empty response from Gemini');

    const chapters = parseChaptersJson(rawText, context.totalPages, mode);
    const meta = data?.usageMetadata || {};
    const inputTokens = Number(meta.promptTokenCount) || 0;
    const outputTokens = Number(meta.candidatesTokenCount) || 0;
    return {
      chapters,
      actualModel: usedModel,
      inputTokens,
      outputTokens,
      totalTokens: Number(meta.totalTokenCount) || inputTokens + outputTokens,
    };
  }

  // OpenAI-compatible providers (Groq, Cerebras, OpenRouter, Mistral, Custom)
  if (context.isLikelyScanned) {
    throw new Error('Scanned PDF requires multimodal Vision (Google Gemini)');
  }

  const endpoint = resolveOpenAiEndpoint(provider, cred.baseUrl);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (trimmedKey) headers.Authorization = `Bearer ${trimmedKey}`;
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'NotebookLM Book Splitter';
  }

  const callOpenAiModel = (targetModel: string, useJsonFormat = true) => {
    const payload: Record<string, unknown> = {
      model: targetModel,
      temperature: 0.1,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: buildCompactTextPayload(context, mode) },
      ],
    };
    if (useJsonFormat) {
      payload.response_format = { type: 'json_object' };
    }
    return fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      },
      timeoutMs ?? 25000,
      signal
    );
  };

  let usedModel = cred.model;
  let response = await callOpenAiModel(usedModel, true);

  // Some reasoning/free models (e.g., Qwen3 on Groq or OpenRouter free tier) reject response_format=json_object with 400
  if (response.status === 400) {
    response = await callOpenAiModel(usedModel, false);
  }

  // If the selected model was deprecated/not found, auto-pick a live model from this provider and retry once
  if (
    provider !== 'custom' &&
    (response.status === 404 || response.status === 400 || response.status === 503 || response.status === 429)
  ) {
    const liveModels = await fetchAvailableProviderModels(provider, trimmedKey);
    const alt = liveModels.find((m) => m.id !== usedModel);
    if (alt) {
      usedModel = alt.id;
      response = await callOpenAiModel(usedModel, false);
    }
  }

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }

  const data = await response.json();
  const rawText: string | undefined = data?.choices?.[0]?.message?.content;
  if (!rawText) throw new Error(`Empty response from ${provider}`);

  const chapters = parseChaptersJson(rawText, context.totalPages, mode);
  const usageObj = data?.usage || {};
  const inputTokens = Number(usageObj.prompt_tokens) || 0;
  const outputTokens = Number(usageObj.completion_tokens) || 0;
  return {
    chapters,
    actualModel: usedModel,
    inputTokens,
    outputTokens,
    totalTokens: Number(usageObj.total_tokens) || inputTokens + outputTokens,
  };
}

export interface AiDetectionResult {
  chapters: ChapterItem[];
  usage: AiUsageReport;
}

/**
 * Smart Multi-Provider Auto-Failover Engine:
 * Tries the primary provider first, then automatically falls back across every
 * other configured provider (ordered fastest-first) until one succeeds!
 */
export async function detectChaptersWithAutoFallback(params: {
  primaryProvider: AiProvider;
  configs: ProviderConfigMap;
  healthMap: Partial<Record<AiProvider, ProviderHealth>>;
  mode: GeminiSplitMode;
  context: GeminiBookContext;
  signal?: AbortSignal;
  disableFallback?: boolean;
  onAttempt?: (provider: AiProvider, model: string, attemptIndex: number, totalCandidates: number) => void;
}): Promise<AiDetectionResult> {
  const { primaryProvider, configs, healthMap, mode, context, signal, disableFallback, onAttempt } = params;

  const configured = ALL_PROVIDERS.filter((p) => {
    const c = configs[p];
    if (p === 'custom') return Boolean(c.baseUrl?.trim() && c.model.trim());
    return Boolean(c.apiKey.trim());
  });

  if (configured.length === 0) {
    throw new Error('No AI provider API key is configured.');
  }

  const ordered: AiProvider[] = disableFallback
    ? configured.includes(primaryProvider)
      ? [primaryProvider]
      : [configured[0]]
    : [
        ...(configured.includes(primaryProvider) ? [primaryProvider] : []),
        ...configured
          .filter((p) => p !== primaryProvider)
          .sort((a, b) => {
            const ha = healthMap[a];
            const hb = healthMap[b];
            if (ha?.ok && !hb?.ok) return -1;
            if (!ha?.ok && hb?.ok) return 1;
            return (ha?.latencyMs ?? 99999) - (hb?.latencyMs ?? 99999);
          }),
      ];

  // If the PDF is scanned and fallback is allowed, prioritize Gemini first because it supports Vision
  if (!disableFallback && context.isLikelyScanned && ordered.includes('gemini')) {
    const idx = ordered.indexOf('gemini');
    ordered.splice(idx, 1);
    ordered.unshift('gemini');
  }

  const fallbackTrail: string[] = [];
  const errors: string[] = [];
  const overallStart = performance.now();

  for (let i = 0; i < ordered.length; i++) {
    if (signal?.aborted) {
      throw new AiCancelledError();
    }
    const p = ordered[i];
    const cred = configs[p];
    onAttempt?.(p, cred.model, i + 1, ordered.length);

    try {
      const result = await runSingleProvider({
        provider: p,
        cred,
        mode,
        context,
        timeoutMs: ordered.length === 1 ? 60000 : 30000,
        signal,
      });

      return {
        chapters: result.chapters,
        usage: {
          provider: p,
          model: result.actualModel,
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
          totalTokens: result.totalTokens,
          durationMs: Math.round(performance.now() - overallStart),
          chaptersFound: result.chapters.length,
          fallbackTrail,
          timestamp: Date.now(),
        },
      };
    } catch (err) {
      if (err instanceof AiCancelledError || signal?.aborted) {
        throw new AiCancelledError();
      }
      const msg = err instanceof Error ? err.message : String(err);
      fallbackTrail.push(`${p}: ${msg}`);
      errors.push(`${p.toUpperCase()} (${cred.model}): ${msg}`);
    }
  }

  throw new Error(errors.join(' | '));
}
