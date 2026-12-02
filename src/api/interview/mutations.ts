import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { interviewQueryKeys } from './keys';
import {
  createInterviewRequest,
  deleteInterviewRequest,
  finishInterviewRequest,
  matchJobDescriptionRequest,
  requestInterviewHintRequest,
  sendInterviewMessageRequest,
  transcribeAnswerRequest,
} from './requests';
import type { ICreateInterviewBody, IInterviewSession, IJobMatchResponse } from './type';

/** Every mutation answers with the whole session: write it straight into the cache. */
const useStoreSession = () => {
  const queryClient = useQueryClient();

  return (session: IInterviewSession) => {
    queryClient.setQueryData(interviewQueryKeys.detail(session.id), session);
    queryClient.invalidateQueries({ queryKey: interviewQueryKeys.list() });
  };
};

export const useCreateInterviewMutation = () => {
  const store = useStoreSession();

  return useMutation<IInterviewSession, IApiError, ICreateInterviewBody>({
    mutationFn: createInterviewRequest,
    onSuccess: store,
  });
};

export const useSendInterviewMessageMutation = () => {
  const store = useStoreSession();
  const queryClient = useQueryClient();

  return useMutation<IInterviewSession, IApiError, { id: string; content?: string; locale: string }>({
    mutationFn: sendInterviewMessageRequest,
    onSuccess: store,
    // The turn may have been saved even though this request failed (reload mid-answer, duplicate turn).
    onError: (_error, { id }) => queryClient.invalidateQueries({ queryKey: interviewQueryKeys.detail(id) }),
  });
};

export const useInterviewHintMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<IInterviewSession, IApiError, { id: string; locale: string }>({
    mutationFn: requestInterviewHintRequest,
    // The cache is cleared on sign-out: a hint that lands afterwards must not put the old account's session back.
    onSuccess: (session) => {
      const key = interviewQueryKeys.detail(session.id);

      if (queryClient.getQueryData(key)) queryClient.setQueryData(key, session);
    },
  });
};

export const useDeleteInterviewMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<void, IApiError, string>({
    mutationFn: deleteInterviewRequest,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: interviewQueryKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: interviewQueryKeys.list() });
    },
  });
};

export const useFinishInterviewMutation = () => {
  const store = useStoreSession();

  return useMutation<IInterviewSession, IApiError, { id: string; locale: string }>({
    mutationFn: finishInterviewRequest,
    onSuccess: store,
  });
};

export const useMatchJobDescriptionMutation = () =>
  useMutation<IJobMatchResponse, IApiError, Parameters<typeof matchJobDescriptionRequest>[0]>({
    mutationFn: matchJobDescriptionRequest,
  });

export const useTranscribeAnswerMutation = () =>
  useMutation<{ text: string }, IApiError, Parameters<typeof transcribeAnswerRequest>[0]>({
    mutationFn: transcribeAnswerRequest,
  });
