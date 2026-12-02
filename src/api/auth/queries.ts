import { useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { authQueryKeys } from './keys';
import { getSessionRequest } from './requests';
import type { ISessionResponse } from './type';

/** For pages that are prerendered without the session (the public ones). */
export const useSessionQuery = () =>
  useQuery<ISessionResponse, IApiError>({ queryKey: authQueryKeys.session(), queryFn: getSessionRequest });
