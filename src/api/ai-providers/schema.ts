import { z } from 'zod';

const baseUrl = z
  .string()
  .trim()
  .max(300)
  .refine((value) => {
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'The endpoint must be an https URL')
  .transform((value) => value.replace(/\/+$/, ''));

const fields = {
  name: z.string().trim().min(1).max(60),
  /** OpenAI-compatible base URL: `/chat/completions` is appended to it. */
  baseUrl,
  model: z.string().trim().min(1).max(100),
  isEnabled: z.boolean().default(true),
};

export const createAiProviderSchema = z.object({ ...fields, apiKey: z.string().trim().min(1).max(500) });

/** An empty key keeps the saved one. */
export const updateAiProviderSchema = z.object({
  ...fields,
  apiKey: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((value) => value || undefined),
});

export const reorderAiProvidersSchema = z.object({ ids: z.array(z.string().min(1)).max(50) });
