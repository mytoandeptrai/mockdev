import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { savedQueryKeys } from './keys';
import {
  deleteSavedQuestionRequest,
  generateSavedOutlineRequest,
  saveQuestionRequest,
  updateSavedQuestionRequest,
} from './requests';
import type { ISavedQuestion, ISaveQuestionBody, IUpdateSavedQuestionBody } from './type';

const useRefreshSaved = () => {
  const queryClient = useQueryClient();

  return () => queryClient.invalidateQueries({ queryKey: savedQueryKeys.all });
};

export const useSaveQuestionMutation = () => {
  const refresh = useRefreshSaved();

  return useMutation<ISavedQuestion, IApiError, ISaveQuestionBody>({
    mutationFn: saveQuestionRequest,
    onSuccess: refresh,
  });
};

export const useUpdateSavedQuestionMutation = () => {
  const refresh = useRefreshSaved();

  return useMutation<ISavedQuestion, IApiError, IUpdateSavedQuestionBody & { id: string }>({
    mutationFn: updateSavedQuestionRequest,
    onSuccess: refresh,
  });
};

export const useDeleteSavedQuestionMutation = () => {
  const refresh = useRefreshSaved();

  return useMutation<void, IApiError, string>({ mutationFn: deleteSavedQuestionRequest, onSuccess: refresh });
};

export const useSavedOutlineMutation = () => {
  const refresh = useRefreshSaved();

  return useMutation<ISavedQuestion, IApiError, { id: string; locale: string }>({
    mutationFn: generateSavedOutlineRequest,
    onSuccess: refresh,
  });
};
