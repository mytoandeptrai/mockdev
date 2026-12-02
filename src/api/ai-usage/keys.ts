import type { TAiUsageDays } from './type';

/** BFF paths (relative to `/api`). */
export const AI_USAGE_KEYS = {
  STATS: '/admin/ai-usage',
} as const;

export const aiUsageQueryKeys = {
  stats: (days: TAiUsageDays) => ['ai-usage', days] as const,
};
