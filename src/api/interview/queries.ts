import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { interviewQueryKeys } from './keys';
import {
  getAdminInterviewRequest,
  getAdminInterviewsRequest,
  getInterviewRequest,
  getInterviewStatsRequest,
  getInterviewsRequest,
} from './requests';
import type {
  IAdminInterviewListResponse,
  IAdminInterviewSession,
  IInterviewListParams,
  IInterviewListResponse,
  IInterviewSession,
  IInterviewStats,
} from './type';

// The lists are unmounted while an interview is created, finished or deleted, and the app default is not to refetch
// on mount: opt in so the history and totals invalidated meanwhile are fresh when the user comes back.
export const useInterviewsQuery = (params: IInterviewListParams) =>
  useQuery<IInterviewListResponse, IApiError>({
    queryKey: interviewQueryKeys.page(params),
    queryFn: () => getInterviewsRequest(params),
    placeholderData: keepPreviousData,
    refetchOnMount: true,
  });

export const useAdminInterviewsQuery = (params: IInterviewListParams) =>
  useQuery<IAdminInterviewListResponse, IApiError>({
    queryKey: interviewQueryKeys.adminPage(params),
    queryFn: () => getAdminInterviewsRequest(params),
    placeholderData: keepPreviousData,
    refetchOnMount: true,
  });

export const useAdminInterviewQuery = (id: string) =>
  useQuery<IAdminInterviewSession, IApiError>({
    queryKey: interviewQueryKeys.adminDetail(id),
    queryFn: () => getAdminInterviewRequest(id),
  });

export const useInterviewStatsQuery = () =>
  useQuery<IInterviewStats, IApiError>({
    queryKey: interviewQueryKeys.stats(),
    queryFn: getInterviewStatsRequest,
    refetchOnMount: true,
  });

export const useInterviewQuery = (id: string) =>
  useQuery<IInterviewSession, IApiError>({
    queryKey: interviewQueryKeys.detail(id),
    queryFn: () => getInterviewRequest(id),
  });
