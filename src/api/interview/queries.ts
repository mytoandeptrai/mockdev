import { useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { interviewQueryKeys } from './keys';
import { getInterviewRequest, getInterviewsRequest } from './requests';
import type { IInterviewSession, IInterviewSummary } from './type';

export const useInterviewsQuery = () =>
  useQuery<IInterviewSummary[], IApiError>({ queryKey: interviewQueryKeys.list(), queryFn: getInterviewsRequest });

export const useInterviewQuery = (id: string) =>
  useQuery<IInterviewSession, IApiError>({
    queryKey: interviewQueryKeys.detail(id),
    queryFn: () => getInterviewRequest(id),
  });
