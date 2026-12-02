import { useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { interviewQueryKeys } from './keys';
import { getInterviewRequest, getInterviewStatsRequest, getInterviewsRequest } from './requests';
import type { IInterviewSession, IInterviewStats, IInterviewSummary } from './type';

// The dashboard is unmounted while an interview is created or finished, and the app default is not to refetch on
// mount: opt in so the history and totals invalidated meanwhile are fresh when the user comes back.
export const useInterviewsQuery = () =>
  useQuery<IInterviewSummary[], IApiError>({
    queryKey: interviewQueryKeys.list(),
    queryFn: getInterviewsRequest,
    refetchOnMount: true,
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
