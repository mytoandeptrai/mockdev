import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { savedQueryKeys } from './keys';
import { getSavedQuestionRequest, getSavedQuestionsRequest, getSavedRefsRequest } from './requests';
import type { ISavedListParams, ISavedQuestion, ISavedQuestionListResponse, ISavedRef } from './type';

// Saving happens on other pages (interview room, question bank), so refetch when the list is opened again.
export const useSavedQuestionsQuery = (params: ISavedListParams) =>
  useQuery<ISavedQuestionListResponse, IApiError>({
    queryKey: savedQueryKeys.list(params),
    queryFn: () => getSavedQuestionsRequest(params),
    placeholderData: keepPreviousData,
    refetchOnMount: true,
  });

export const useSavedRefsQuery = () =>
  useQuery<ISavedRef[], IApiError>({ queryKey: savedQueryKeys.refs(), queryFn: getSavedRefsRequest });

export const useSavedQuestionQuery = (id: string | null) =>
  useQuery<ISavedQuestion, IApiError>({
    queryKey: savedQueryKeys.detail(id ?? ''),
    queryFn: () => getSavedQuestionRequest(id as string),
    enabled: Boolean(id),
  });
