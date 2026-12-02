import { useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { settingsQueryKeys } from './keys';
import { getAppSettingsRequest } from './requests';
import type { IAppSettings } from './type';

// An admin can change a setting at any time: read it again whenever a page that depends on it opens.
export const useAppSettingsQuery = () =>
  useQuery<IAppSettings, IApiError>({
    queryKey: settingsQueryKeys.all,
    queryFn: getAppSettingsRequest,
    refetchOnMount: true,
  });
