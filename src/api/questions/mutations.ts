import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { questionQueryKeys } from './keys';
import { createQuestionRequest, deleteQuestionRequest, runIngestionRequest, updateQuestionRequest } from './requests';
import type { IQuestionBody, IQuestionPatch } from './schema';
import type { IIngestionResult, IQuestion } from './type';

const useInvalidateQuestions = () => {
  const queryClient = useQueryClient();

  return () => queryClient.invalidateQueries({ queryKey: questionQueryKeys.all });
};

export const useCreateQuestionMutation = () => {
  const invalidate = useInvalidateQuestions();

  return useMutation<IQuestion, IApiError, IQuestionBody>({ mutationFn: createQuestionRequest, onSuccess: invalidate });
};

export const useUpdateQuestionMutation = () => {
  const invalidate = useInvalidateQuestions();

  return useMutation<IQuestion, IApiError, { id: string; body: IQuestionPatch }>({
    mutationFn: updateQuestionRequest,
    onSuccess: invalidate,
  });
};

export const useDeleteQuestionMutation = () => {
  const invalidate = useInvalidateQuestions();

  return useMutation<void, IApiError, string>({ mutationFn: deleteQuestionRequest, onSuccess: invalidate });
};

export const useRunIngestionMutation = () => {
  const invalidate = useInvalidateQuestions();

  return useMutation<IIngestionResult, IApiError>({ mutationFn: runIngestionRequest, onSuccess: invalidate });
};
