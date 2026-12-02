import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { settingsQueryKeys } from './keys';
import { updateAppSettingsRequest } from './requests';
import type { IAppSettings } from './type';

export const useUpdateAppSettingsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<IAppSettings, IApiError, IAppSettings>({
    mutationFn: updateAppSettingsRequest,
    onSuccess: (settings) => queryClient.setQueryData(settingsQueryKeys.all, settings),
  });
};
