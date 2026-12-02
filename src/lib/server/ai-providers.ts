import 'server-only';

import { isIP } from 'node:net';
import type { z } from 'zod';

import type { createAiProviderSchema, updateAiProviderSchema } from '@/api/ai-providers/schema';
import type { IAiProvider, IAiProviderList } from '@/api/ai-providers/type';
import { env } from '@/constants/env';
import { HttpStatus } from '@/enums/enum';
import { prisma } from '@/lib/server/prisma';
import { decryptSecret, encryptSecret, maskSecret } from '@/lib/server/secret-box';

export interface ILlmProvider {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  headers?: Record<string, string>;
}

const ENV_PREFIX = 'env-';
const CACHE_MS = 30_000;

/** Providers from the deployment's environment: Gemini first, the generic fallback second. */
const getEnvProviders = (): ILlmProvider[] => {
  const providers: ILlmProvider[] = [];

  if (env.GEMINI_API_KEY) {
    providers.push({
      id: `${ENV_PREFIX}gemini`,
      name: 'gemini',
      baseUrl: env.GEMINI_BASE_URL,
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL,
    });
  }

  if (env.AGNES_API_KEY && env.LLM_BASE_URL && env.LLM_MODEL) {
    providers.push({
      id: `${ENV_PREFIX}fallback`,
      name: 'fallback',
      baseUrl: env.LLM_BASE_URL,
      apiKey: env.AGNES_API_KEY,
      model: env.LLM_MODEL,
    });
  }

  return providers;
};

/** The opencode gateway refuses requests that carry no session id. */
const withGatewayHeaders = (provider: ILlmProvider): ILlmProvider =>
  provider.baseUrl.includes('opencode')
    ? { ...provider, headers: { 'x-opencode-session': crypto.randomUUID() } }
    : provider;

const readRows = () => prisma.aiProvider.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] });

type Row = Awaited<ReturnType<typeof readRows>>[number];

/**
 * What the saved keys are encrypted with: `AI_SETTINGS_SECRET` when the deployment sets one, otherwise the database
 * connection string, which is a server-only secret every deployment already has. Changing either makes the saved
 * keys unreadable.
 */
const getSecret = (): string | undefined => env.AI_SETTINGS_SECRET ?? env.DATABASE_URL;

const decryptKey = (row: Row): string | null => {
  const secret = getSecret();

  return secret ? decryptSecret(secret, row.apiKeyEnc) : null;
};

let cache: { rows: Row[]; until: number } | null = null;

const readCachedRows = async (): Promise<Row[]> => {
  if (cache && cache.until > Date.now()) return cache.rows;

  try {
    cache = { rows: await readRows(), until: Date.now() + CACHE_MS };

    return cache.rows;
  } catch (error) {
    // The environment's providers still work when the settings cannot be read.
    console.error(`Could not read the AI providers: ${error instanceof Error ? error.message : String(error)}`);

    return cache?.rows ?? [];
  }
};

/**
 * Providers in the order they are tried: the enabled ones an admin saved, then the environment's.
 * Saved providers are cached for 30 seconds per server instance.
 */
export const getLlmProviders = async (): Promise<ILlmProvider[]> => {
  const saved = (await readCachedRows()).flatMap((row): ILlmProvider[] => {
    const apiKey = row.isEnabled ? decryptKey(row) : null;

    return apiKey ? [{ id: row.id, name: row.name, baseUrl: row.baseUrl, apiKey, model: row.model }] : [];
  });

  return [...saved, ...getEnvProviders()].map(withGatewayHeaders);
};

const toView = (row: Row): IAiProvider => {
  const apiKey = decryptKey(row);

  return {
    id: row.id,
    name: row.name,
    baseUrl: row.baseUrl,
    model: row.model,
    keyMask: apiKey ? maskSecret(apiKey) : '',
    isEnabled: row.isEnabled,
    source: 'admin',
  };
};

export const listAiProviders = async (): Promise<IAiProviderList> => {
  const rows = await readRows();

  cache = { rows, until: Date.now() + CACHE_MS };

  return {
    providers: [
      ...rows.map(toView),
      ...getEnvProviders().map(
        (provider): IAiProvider => ({
          id: provider.id,
          name: provider.name,
          baseUrl: provider.baseUrl,
          model: provider.model,
          keyMask: maskSecret(provider.apiKey),
          isEnabled: true,
          source: 'env',
        })
      ),
    ],
    canSaveKeys: Boolean(getSecret()),
  };
};

const PRIVATE_V4 = /^(0|10|127|169\.254|172\.(1[6-9]|2\d|3[01])|192\.168|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\./;

/** Server-side calls must not be pointed at this deployment's own network. */
export const isPublicEndpoint = (baseUrl: string): boolean => {
  let url: URL;

  try {
    url = new URL(baseUrl);
  } catch {
    return false;
  }

  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();

  if (url.protocol !== 'https:' || url.username || url.password) return false;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local')) {
    return false;
  }
  if (isIP(host) === 6) return false;
  if (isIP(host) === 4) return !PRIVATE_V4.test(`${host}.`);

  return host.includes('.');
};

const assertEndpoint = (baseUrl: string) => {
  if (!isPublicEndpoint(baseUrl)) {
    throw { status: HttpStatus.BAD_REQUEST, message: 'The endpoint is not allowed', errorCode: 'endpoint_invalid' };
  }
};

const requireSecret = (): string => {
  const secret = getSecret();

  if (!secret) {
    throw {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      message: 'No secret to encrypt the key with',
      errorCode: 'secret_missing',
    };
  }

  return secret;
};

const MAX_PROVIDERS = 20;

export const createAiProvider = async (input: z.output<typeof createAiProviderSchema>): Promise<IAiProviderList> => {
  const secret = requireSecret();

  assertEndpoint(input.baseUrl);

  const { _count, _max } = await prisma.aiProvider.aggregate({ _count: true, _max: { position: true } });

  if (_count >= MAX_PROVIDERS) {
    throw { status: HttpStatus.BAD_REQUEST, message: 'Too many providers', errorCode: 'too_many_providers' };
  }

  await prisma.aiProvider.create({
    data: {
      name: input.name,
      baseUrl: input.baseUrl,
      model: input.model,
      isEnabled: input.isEnabled,
      apiKeyEnc: encryptSecret(secret, input.apiKey),
      position: (_max.position ?? -1) + 1,
    },
  });

  return listAiProviders();
};

const findRow = async (id: string): Promise<Row> => {
  const row = await prisma.aiProvider.findUnique({ where: { id } });

  if (!row) throw { status: HttpStatus.NOT_FOUND, message: 'Provider not found' };

  return row;
};

export const updateAiProvider = async (
  id: string,
  input: z.output<typeof updateAiProviderSchema>
): Promise<IAiProviderList> => {
  const row = await findRow(id);

  assertEndpoint(input.baseUrl);

  // A saved key is only ever sent to the host it was entered for.
  if (!input.apiKey && (new URL(input.baseUrl).host !== new URL(row.baseUrl).host || decryptKey(row) === null)) {
    throw { status: HttpStatus.BAD_REQUEST, message: 'Enter the API key again', errorCode: 'key_required' };
  }

  await prisma.aiProvider.update({
    where: { id },
    data: {
      name: input.name,
      baseUrl: input.baseUrl,
      model: input.model,
      isEnabled: input.isEnabled,
      ...(input.apiKey ? { apiKeyEnc: encryptSecret(requireSecret(), input.apiKey) } : {}),
    },
  });

  return listAiProviders();
};

export const deleteAiProvider = async (id: string): Promise<IAiProviderList> => {
  await findRow(id);
  await prisma.aiProvider.delete({ where: { id } });

  return listAiProviders();
};

/** `ids` is the new order of the saved providers; ids it leaves out keep their place after the listed ones. */
export const reorderAiProviders = async (ids: string[]): Promise<IAiProviderList> => {
  const rows = await readRows();
  const known = new Set(rows.map((row) => row.id));
  const listed = [...new Set(ids)].filter((id) => known.has(id));
  const order = [...listed, ...rows.map((row) => row.id).filter((id) => !listed.includes(id))];

  await prisma.$transaction(
    order.map((id, position) => prisma.aiProvider.update({ where: { id }, data: { position } }))
  );

  return listAiProviders();
};

/** A saved or environment provider with its key, for a connection test. Disabled ones can be tested too. */
export const getProviderForTest = async (id: string): Promise<ILlmProvider> => {
  if (id.startsWith(ENV_PREFIX)) {
    const provider = getEnvProviders().find((entry) => entry.id === id);

    if (!provider) throw { status: HttpStatus.NOT_FOUND, message: 'Provider not found' };

    return withGatewayHeaders(provider);
  }

  const row = await findRow(id);
  const apiKey = decryptKey(row);

  if (!apiKey) {
    throw { status: HttpStatus.BAD_REQUEST, message: 'Enter the API key again', errorCode: 'key_required' };
  }

  return withGatewayHeaders({ id: row.id, name: row.name, baseUrl: row.baseUrl, apiKey, model: row.model });
};
