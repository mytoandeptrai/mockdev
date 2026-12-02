import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { resumeQueryKeys } from './keys';
import { parseResumeRequest } from './requests';
import type { IResume } from './type';

export const useParseResumeMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<IResume, IApiError, { file: File; locale: string }>({
    mutationFn: parseResumeRequest,
    onSuccess: (resume) => queryClient.setQueryData(resumeQueryKeys.latest(), resume),
  });
};
