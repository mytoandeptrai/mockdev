import { useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { resumeQueryKeys } from './keys';
import { getLatestResumeRequest } from './requests';
import type { IResume } from './type';

export const useLatestResumeQuery = () =>
  useQuery<IResume | null, IApiError>({ queryKey: resumeQueryKeys.latest(), queryFn: getLatestResumeRequest });
