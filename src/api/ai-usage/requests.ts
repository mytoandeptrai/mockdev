import { requestInternal } from '@/api';
import { AI_USAGE_KEYS } from './keys';
import type { IAiUsage, TAiUsageDays } from './type';

export const getAiUsageRequest = async (days: TAiUsageDays): Promise<IAiUsage> =>
  (await requestInternal.get<IAiUsage>(AI_USAGE_KEYS.STATS, { params: { days } })).data;
