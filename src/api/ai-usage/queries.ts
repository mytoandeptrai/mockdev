import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { aiUsageQueryKeys } from './keys';
import { getAiUsageRequest } from './requests';
import type { IAiUsage, TAiUsageDays } from './type';

export const useAiUsageQuery = (days: TAiUsageDays) =>
  useQuery<IAiUsage, IApiError>({
    queryKey: aiUsageQueryKeys.stats(days),
    queryFn: () => getAiUsageRequest(days),
    placeholderData: keepPreviousData,
  });
