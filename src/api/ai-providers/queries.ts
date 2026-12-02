import { useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { aiProviderQueryKeys } from './keys';
import { getAiProvidersRequest } from './requests';
import type { IAiProviderList } from './type';

export const useAiProvidersQuery = () =>
  useQuery<IAiProviderList, IApiError>({ queryKey: aiProviderQueryKeys.all, queryFn: getAiProvidersRequest });
