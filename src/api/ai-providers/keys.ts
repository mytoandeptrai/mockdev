/** BFF paths (relative to `/api`). */
export const AI_PROVIDER_KEYS = {
  LIST: '/admin/ai-providers',
  DETAIL: '/admin/ai-providers/:id',
  TEST: '/admin/ai-providers/:id/test',
  ORDER: '/admin/ai-providers/order',
} as const;

export const aiProviderQueryKeys = {
  all: ['ai-providers'] as const,
};
