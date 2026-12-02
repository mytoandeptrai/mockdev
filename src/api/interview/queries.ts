import { useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { interviewQueryKeys } from './keys';
import { getInterviewRequest, getInterviewStatsRequest, getInterviewsRequest } from './requests';
import type { IInterviewSession, IInterviewStats, IInterviewSummary } from './type';

export const useInterviewsQuery = () =>
  useQuery<IInterviewSummary[], IApiError>({ queryKey: interviewQueryKeys.list(), queryFn: getInterviewsRequest });

export const useInterviewStatsQuery = () =>
  useQuery<IInterviewStats, IApiError>({ queryKey: interviewQueryKeys.stats(), queryFn: getInterviewStatsRequest });

export const useInterviewQuery = (id: string) =>
  useQuery<IInterviewSession, IApiError>({
    queryKey: interviewQueryKeys.detail(id),
    queryFn: () => getInterviewRequest(id),
  });
