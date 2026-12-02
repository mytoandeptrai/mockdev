import { useMutation, useQueryClient } from '@tanstack/react-query';

import { billingQueryKeys } from '@/api/billing/keys';
import { interviewQueryKeys } from '@/api/interview/keys';
import type { IApiError } from '@/types/type';
import { adminUserQueryKeys } from './keys';
import {
  assignUserPlanRequest,
  deleteAdminUserRequest,
  resetUserPlanRequest,
  updateAdminUserRequest,
} from './requests';
import type { IAdminUser, IAssignUserPlanBody, IUpdateAdminUserBody } from './type';

/** Every change shows up in the list, the detail page and the admin payment and interview tables. */
const useRefreshUsers = () => {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminUserQueryKeys.all }),
      queryClient.invalidateQueries({ queryKey: billingQueryKeys.all }),
      queryClient.invalidateQueries({ queryKey: interviewQueryKeys.list() }),
    ]);
};

export const useUpdateAdminUserMutation = () => {
  const refresh = useRefreshUsers();

  return useMutation<IAdminUser, IApiError, IUpdateAdminUserBody & { id: string }>({
    mutationFn: updateAdminUserRequest,
    onSuccess: refresh,
  });
};

export const useAssignUserPlanMutation = () => {
  const refresh = useRefreshUsers();

  return useMutation<IAdminUser, IApiError, IAssignUserPlanBody & { id: string }>({
    mutationFn: assignUserPlanRequest,
    onSuccess: refresh,
  });
};

export const useResetUserPlanMutation = () => {
  const refresh = useRefreshUsers();

  return useMutation<IAdminUser, IApiError, string>({ mutationFn: resetUserPlanRequest, onSuccess: refresh });
};

export const useDeleteAdminUserMutation = () => {
  const refresh = useRefreshUsers();

  return useMutation<void, IApiError, string>({
    mutationFn: deleteAdminUserRequest,
    // Not awaited: the caller leaves the deleted account's page before its queries refetch and fail.
    onSuccess: () => {
      void refresh();
    },
  });
};
