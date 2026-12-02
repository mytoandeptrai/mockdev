import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { adminUserQueryKeys } from './keys';
import { getAdminUserRequest, getAdminUsersRequest } from './requests';
import type { IAdminUserDetail, IAdminUserListParams, IAdminUserListResponse } from './type';

export const useAdminUsersQuery = (params: IAdminUserListParams) =>
  useQuery<IAdminUserListResponse, IApiError>({
    queryKey: adminUserQueryKeys.page(params),
    queryFn: () => getAdminUsersRequest(params),
    placeholderData: keepPreviousData,
    refetchOnMount: true,
  });

export const useAdminUserQuery = (id: string) =>
  useQuery<IAdminUserDetail, IApiError>({
    queryKey: adminUserQueryKeys.detail(id),
    queryFn: () => getAdminUserRequest(id),
    refetchOnMount: true,
  });
