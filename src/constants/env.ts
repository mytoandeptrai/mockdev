import { z } from 'zod';

import { AppEnv } from '@/enums/enum';

const emptyToUndefined = (value: string | undefined) => (value === '' ? undefined : value);

const envSchema = z.object({
  APP_ENV: z.enum(AppEnv).default(AppEnv.DEVELOPMENT),
  /** Public origin of this app. Used for canonical URLs, sitemap and Open Graph. */
  APP_URL: z.string().default('http://localhost:3000'),
  /** Google Search Console verification token (the `content` of the meta tag). Optional. */
  GOOGLE_SITE_VERIFICATION: z.string().min(1).optional(),
  /** Backend origin the BFF route handlers forward to. Never called from the browser. Unset = demo mode. */
  API_URL: z.string().optional(),

  /** Supabase project (Auth + Storage). Public by design: the anon key is protected by RLS. */
  SUPABASE_URL: z.url().optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_STORAGE_BUCKET_CV: z.string().min(1).default('cv-uploads'),

  /** Postgres connection strings (server only). `DIRECT_URL` is used by the Prisma CLI for schema changes. */
  DATABASE_URL: z.string().startsWith('postgres').optional(),
  DIRECT_URL: z.string().startsWith('postgres').optional(),

  /** Primary LLM: OpenAI-compatible Gemini endpoint (server only). */
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_BASE_URL: z.url().default('https://generativelanguage.googleapis.com/v1beta/openai'),
  GEMINI_MODEL: z.string().min(1).default('gemini-3-flash-preview'),

  /** Fallback LLM: any OpenAI-compatible endpoint (server only). */
  LLM_BASE_URL: z.url().optional(),
  LLM_MODEL: z.string().min(1).optional(),
  AGNES_API_KEY: z.string().min(1).optional(),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(250_000),
  /** Encrypts the API keys admins save in the AI settings (server only). Optional: `DATABASE_URL` is used without it. */
  AI_SETTINGS_SECRET: z.string().min(16).optional(),

  /** PayOS payment channel (server only). The three keys come together: any missing key closes payments. */
  PAYOS_CLIENT_ID: z.string().min(1).optional(),
  PAYOS_API_KEY: z.string().min(1).optional(),
  PAYOS_CHECKSUM_KEY: z.string().min(1).optional(),
  PAYOS_BASE_URL: z.url().default('https://api-merchant.payos.vn'),
  /** `true` = without PayOS keys, orders are paid with a "simulate payment" button. Never enable in production. */
  PAYMENT_MOCK: z.stringbool().default(false),
});

/**
 * Typed, validated environment.
 *
 * Next.js only inlines `NEXT_PUBLIC_*` values on a literal `process.env.NAME` access,
 * so every variable is listed explicitly instead of spreading `process.env`.
 */
export const env = envSchema.parse({
  APP_ENV: emptyToUndefined(process.env.NEXT_PUBLIC_APP_ENV),
  APP_URL: emptyToUndefined(process.env.NEXT_PUBLIC_APP_URL)?.replace(/\/$/, ''),
  GOOGLE_SITE_VERIFICATION: emptyToUndefined(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION),
  API_URL: emptyToUndefined(process.env.NEXT_PUBLIC_API_URL)?.replace(/\/$/, ''),
  SUPABASE_URL: emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL)?.replace(/\/$/, ''),
  SUPABASE_ANON_KEY: emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  SUPABASE_STORAGE_BUCKET_CV: emptyToUndefined(process.env.SUPABASE_STORAGE_BUCKET_CV),
  DATABASE_URL: emptyToUndefined(process.env.DATABASE_URL),
  DIRECT_URL: emptyToUndefined(process.env.DIRECT_URL),
  GEMINI_API_KEY: emptyToUndefined(process.env.GEMINI_API_KEY),
  GEMINI_BASE_URL: emptyToUndefined(process.env.GEMINI_BASE_URL)?.replace(/\/$/, ''),
  GEMINI_MODEL: emptyToUndefined(process.env.GEMINI_MODEL),
  LLM_BASE_URL: emptyToUndefined(process.env.LLM_BASE_URL)?.replace(/\/$/, ''),
  LLM_MODEL: emptyToUndefined(process.env.LLM_MODEL),
  AGNES_API_KEY: emptyToUndefined(process.env.AGNES_API_KEY),
  LLM_TIMEOUT_MS: emptyToUndefined(process.env.LLM_TIMEOUT_MS),
  AI_SETTINGS_SECRET: emptyToUndefined(process.env.AI_SETTINGS_SECRET),
  PAYOS_CLIENT_ID: emptyToUndefined(process.env.PAYOS_CLIENT_ID),
  PAYOS_API_KEY: emptyToUndefined(process.env.PAYOS_API_KEY),
  PAYOS_CHECKSUM_KEY: emptyToUndefined(process.env.PAYOS_CHECKSUM_KEY),
  PAYOS_BASE_URL: emptyToUndefined(process.env.PAYOS_BASE_URL)?.replace(/\/$/, ''),
  PAYMENT_MOCK: emptyToUndefined(process.env.PAYMENT_MOCK),
});

type Env = typeof env;

/**
 * Read a variable that a feature cannot work without. Optional in the schema so the app still builds and tests
 * run without secrets; the feature fails loudly here instead of with an obscure error downstream.
 */
export const requireEnv = <K extends keyof Env>(key: K): NonNullable<Env[K]> => {
  const value = env[key];

  if (value === undefined || value === null) throw new Error(`Missing environment variable for "${key}"`);

  return value as NonNullable<Env[K]>;
};

export const isProductionEnv = env.APP_ENV === AppEnv.PRODUCTION;
export const isDevelopmentEnv = env.APP_ENV === AppEnv.DEVELOPMENT;
export const isServer = typeof window === 'undefined';
/** No external backend configured: `backendRequest` (media proxy) answers 501. */
export const isDemoMode = !env.API_URL;
