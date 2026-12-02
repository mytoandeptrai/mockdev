import type { z } from 'zod';

import type { aiProviderPricesSchema, createAiProviderSchema, updateAiProviderSchema } from './schema';

export interface IAiProvider {
  id: string;
  name: string;
  baseUrl: string;
  model: string;
  /** The key with everything but its ends hidden; empty when it can no longer be decrypted. */
  keyMask: string;
  isEnabled: boolean;
  /** USD per 1,000,000 prompt / completion tokens, for the cost statistics; `null` when not entered. */
  inputPrice: number | null;
  outputPrice: number | null;
  /** `env` providers come from the deployment's environment and are read-only. */
  source: 'admin' | 'env';
}

export interface IAiProviderList {
  /** In the order they are tried: the admin's own first, then the environment's. */
  providers: IAiProvider[];
  /** `false` when the deployment has nothing to encrypt keys with, so they cannot be stored. */
  canSaveKeys: boolean;
}

export interface IAiProviderTestResult {
  ok: boolean;
  ms: number;
  /** HTTP status of the provider's answer, when it answered. */
  status?: number;
}

export type ICreateAiProviderBody = z.input<typeof createAiProviderSchema>;
export type IUpdateAiProviderBody = z.input<typeof updateAiProviderSchema>;
export type IAiProviderPricesBody = z.input<typeof aiProviderPricesSchema>;
