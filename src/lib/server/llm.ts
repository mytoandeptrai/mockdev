import type { z } from 'zod';

import { env } from '@/constants/env';

export interface ILlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ILlmProvider {
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  headers?: Record<string, string>;
}

interface ILlmOptions {
  temperature?: number;
  /** Ask the provider for a JSON object (OpenAI `response_format`). */
  json?: boolean;
}

/** Primary first, fallback second. A provider without credentials is skipped. */
export const getLlmProviders = (): ILlmProvider[] => {
  const providers: ILlmProvider[] = [];

  if (env.GEMINI_API_KEY) {
    providers.push({
      name: 'gemini',
      baseUrl: env.GEMINI_BASE_URL,
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL,
    });
  }

  if (env.AGNES_API_KEY && env.LLM_BASE_URL && env.LLM_MODEL) {
    providers.push({
      name: 'fallback',
      baseUrl: env.LLM_BASE_URL,
      apiKey: env.AGNES_API_KEY,
      model: env.LLM_MODEL,
      // The opencode gateway refuses requests that carry no session id.
      headers: { 'x-opencode-session': crypto.randomUUID() },
    });
  }

  return providers;
};

const callProvider = async (provider: ILlmProvider, messages: ILlmMessage[], options: ILlmOptions): Promise<string> => {
  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey}`,
      ...provider.headers,
    },
    body: JSON.stringify({
      model: provider.model,
      messages,
      temperature: options.temperature ?? 0.4,
      ...(options.json ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: AbortSignal.timeout(env.LLM_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`${provider.name} answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }

  const body = (await response.json()) as { choices?: { message?: { content?: string | null } }[] };
  const content = body.choices?.[0]?.message?.content?.trim();

  if (!content) throw new Error(`${provider.name} returned an empty completion`);

  return content;
};

export const LLM_UNAVAILABLE_CODE = 'ai_unavailable';

/** Chat completion with automatic fallback to the secondary provider. */
export const chatCompletion = async (messages: ILlmMessage[], options: ILlmOptions = {}): Promise<string> => {
  const providers = getLlmProviders();

  if (!providers.length) throw { status: 503, message: 'No LLM provider is configured' };

  const failures: string[] = [];

  for (const provider of providers) {
    try {
      return await callProvider(provider, messages, options);
    } catch (error) {
      failures.push(error instanceof Error ? error.message : String(error));
    }
  }

  // Provider answers can carry account details: they go to the server log, the browser gets a stable code.
  console.error(`LLM request failed: ${failures.join(' | ')}`);

  throw { status: 503, message: 'The AI provider is unavailable', errorCode: LLM_UNAVAILABLE_CODE };
};

/** Models sometimes wrap JSON in a Markdown fence or add a sentence around it. */
export const extractJson = (text: string): unknown => {
  const trimmed = text.trim();
  // A fence inside the JSON is a code example in a string value, so the raw text is tried before any fence body.
  const candidates = [trimmed, ...[...trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map((match) => match[1])];

  for (const candidate of candidates) {
    const start = candidate.search(/[[{]/);
    const end = Math.max(candidate.lastIndexOf('}'), candidate.lastIndexOf(']'));

    if (start === -1 || end <= start) continue;

    try {
      return JSON.parse(candidate.slice(start, end + 1));
    } catch {
      // Try the next candidate.
    }
  }

  throw new Error('No valid JSON found in the completion');
};

/** Structured output: the completion is parsed and validated with `schema`, retrying with the error fed back. */
export const chatCompletionJson = async <T extends z.ZodType>(
  messages: ILlmMessage[],
  schema: T,
  options: Omit<ILlmOptions, 'json'> = {}
): Promise<z.output<T>> => {
  let conversation = messages;
  let lastError = '';

  for (let attempt = 0; attempt < 3; attempt++) {
    const completion = await chatCompletion(conversation, { ...options, json: true });

    try {
      return schema.parse(extractJson(completion));
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      conversation = [
        ...messages,
        { role: 'assistant', content: completion },
        {
          role: 'user',
          content: `That was not valid. Fix it and answer with JSON only. Problem: ${lastError.slice(0, 500)}`,
        },
      ];
    }
  }

  throw { status: 502, message: `LLM returned invalid structured output: ${lastError.slice(0, 300)}` };
};
