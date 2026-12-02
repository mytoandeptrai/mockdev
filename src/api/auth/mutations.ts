import { useMutation } from '@tanstack/react-query';

import { useSessionStore } from '@/stores';
import type { IApiError } from '@/types/type';
import { logoutRequest } from './requests';

export const useLogoutMutation = () =>
  useMutation<void, IApiError>({
    mutationKey: ['logout'],
    mutationFn: logoutRequest,
    onSuccess: () => useSessionStore.getState().clearSession(),
  });
