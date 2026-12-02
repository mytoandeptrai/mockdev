import { useMutation } from '@tanstack/react-query';

import { useSessionStore } from '@/stores';
import type { IApiError } from '@/types/type';
import { loginRequest, logoutRequest, registerRequest } from './requests';
import type { ILoginBody, ILoginResponse, IRegisterBody, IRegisterResponse } from './type';

export const useLoginMutation = () =>
  useMutation<ILoginResponse, IApiError, ILoginBody>({
    mutationKey: ['login'],
    mutationFn: loginRequest,
    onSuccess: () => useSessionStore.getState().startSession(),
  });

export const useRegisterMutation = () =>
  useMutation<IRegisterResponse, IApiError, IRegisterBody>({
    mutationKey: ['register'],
    mutationFn: registerRequest,
    onSuccess: ({ needsEmailConfirmation }) => {
      if (!needsEmailConfirmation) useSessionStore.getState().startSession();
    },
  });

export const useLogoutMutation = () =>
  useMutation<void, IApiError>({
    mutationKey: ['logout'],
    mutationFn: logoutRequest,
    onSuccess: () => useSessionStore.getState().clearSession(),
  });
