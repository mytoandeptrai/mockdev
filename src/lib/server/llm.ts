import type { z } from 'zod';

import type { IAiProviderTestResult } from '@/api/ai-providers/type';
import { env } from '@/constants/env';
import { getLlmProviders, type ILlmProvider } from '@/lib/server/ai-providers';
import { type IAiCallContext, type IAiTokenUsage, logAiCall } from '@/lib/server/ai-usage';

export interface ILlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ILlmOptions {
  /** What the call is for and who caused it, for the admin usage statistics. */
  usage: IAiCallContext;
  temperature?: number;
  /** Ask the provider for a JSON object (OpenAI `response_format`). */
  json?: boolean;
}

class ProviderStatusError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

class EmptyCompletionError extends Error {
  constructor(
    message: string,
    readonly usage?: IAiTokenUsage
  ) {
    super(message);
  }
}

const callProvider = async (
  provider: ILlmProvider,
  messages: ILlmMessage[],
  options: Omit<ILlmOptions, 'usage'> & { timeoutMs?: number }
): Promise<{ content: string; usage?: IAiTokenUsage }> => {
  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: 'POST',
    // A redirect would carry the request (and its key) to a host nobody validated.
    redirect: 'error',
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
    signal: AbortSignal.timeout(options.timeoutMs ?? env.LLM_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new ProviderStatusError(
      `${provider.name} answered ${response.status}: ${(await response.text()).slice(0, 300)}`,
      response.status
    );
  }

  const body = (await response.json()) as {
    choices?: { message?: { content?: string | null } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
  };
  const content = body.choices?.[0]?.message?.content?.trim();
  // Left out when the provider does not report it, so the call counts as "cost unknown" rather than free.
  const usage = body.usage && {
    promptTokens: body.usage.prompt_tokens ?? 0,
    completionTokens: body.usage.completion_tokens ?? 0,
    cost: body.usage.cost,
  };

  // An empty answer is still billed: the usage travels with the error.
  if (!content) throw new EmptyCompletionError(`${provider.name} returned an empty completion`, usage);

  return { content, usage };
};

export const LLM_UNAVAILABLE_CODE = 'ai_unavailable';

/** One tiny completion, to tell an admin whether a provider's endpoint, model and key work. */
export const testProvider = async (provider: ILlmProvider): Promise<IAiProviderTestResult> => {
  const start = Date.now();

  try {
    await callProvider(provider, [{ role: 'user', content: 'Reply with the single word: ok' }], { timeoutMs: 20_000 });

    return { ok: true, ms: Date.now() - start };
  } catch (error) {
    // The provider's answer can carry account details: only its status goes back to the browser.
    console.error(`AI provider test failed: ${error instanceof Error ? error.message : String(error)}`);

    return {
      ok: false,
      ms: Date.now() - start,
      ...(error instanceof ProviderStatusError ? { status: error.status } : {}),
    };
  }
};

/** Chat completion that moves on to the next provider when one fails. */
export const chatCompletion = async (messages: ILlmMessage[], options: ILlmOptions): Promise<string> => {
  const providers = await getLlmProviders();

  if (!providers.length) throw { status: 503, message: 'No LLM provider is configured' };

  const failures: string[] = [];

  for (const provider of providers) {
    const start = Date.now();

    try {
      const { content, usage } = await callProvider(provider, messages, options);

      await logAiCall({ ...options.usage, provider, ms: Date.now() - start, usage });

      return content;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      failures.push(message);
      await logAiCall({
        ...options.usage,
        provider,
        ms: Date.now() - start,
        usage: error instanceof EmptyCompletionError ? error.usage : undefined,
        error: { message, status: error instanceof ProviderStatusError ? error.status : undefined },
      });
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
  options: Omit<ILlmOptions, 'json'>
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
