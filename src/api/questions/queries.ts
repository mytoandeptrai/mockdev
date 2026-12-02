import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { questionQueryKeys } from './keys';
import {
  getAdminQuestionRequest,
  getAdminQuestionsRequest,
  getQuestionRequest,
  getQuestionsRequest,
  getSubCategoriesRequest,
} from './requests';
import type { IQuestion, IQuestionListParams, IQuestionListResponse } from './type';

export const useQuestionsQuery = (params: IQuestionListParams) =>
  useQuery<IQuestionListResponse, IApiError>({
    queryKey: questionQueryKeys.list(params),
    queryFn: () => getQuestionsRequest(params),
    placeholderData: keepPreviousData,
  });

export const useAdminQuestionsQuery = (params: IQuestionListParams) =>
  useQuery<IQuestionListResponse, IApiError>({
    queryKey: questionQueryKeys.adminList(params),
    queryFn: () => getAdminQuestionsRequest(params),
    placeholderData: keepPreviousData,
  });

/** `admin`: read through the admin endpoint, which also serves questions that are not approved. */
export const useQuestionQuery = (id: string | null, { admin = false }: { admin?: boolean } = {}) =>
  useQuery<IQuestion, IApiError>({
    queryKey: [...questionQueryKeys.detail(id ?? ''), admin],
    queryFn: () => (admin ? getAdminQuestionRequest(id as string) : getQuestionRequest(id as string)),
    enabled: Boolean(id),
  });

export const useSubCategoriesQuery = (category?: string) =>
  useQuery<string[], IApiError>({
    queryKey: questionQueryKeys.subCategories(category),
    queryFn: () => getSubCategoriesRequest(category),
    staleTime: 60_000,
  });
