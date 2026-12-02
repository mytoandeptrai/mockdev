import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { billingQueryKeys } from './keys';
import {
  activateOrderRequest,
  cancelOrderRequest,
  createOrderRequest,
  createPlanRequest,
  mockPayOrderRequest,
  updatePlanRequest,
} from './requests';
import type {
  IAdminPaymentOrder,
  ICreateOrderBody,
  ICreatePlanBody,
  IPaymentOrder,
  IPlan,
  IUpdatePlanBody,
} from './type';

const useRefreshBilling = () => {
  const queryClient = useQueryClient();

  return () => queryClient.invalidateQueries({ queryKey: billingQueryKeys.all });
};

export const useCreateOrderMutation = () => {
  const refresh = useRefreshBilling();

  return useMutation<IPaymentOrder, IApiError, ICreateOrderBody>({
    mutationFn: createOrderRequest,
    onSuccess: refresh,
  });
};

export const useCancelOrderMutation = () => {
  const refresh = useRefreshBilling();

  return useMutation<IPaymentOrder, IApiError, number>({ mutationFn: cancelOrderRequest, onSuccess: refresh });
};

export const useMockPayOrderMutation = () => {
  const refresh = useRefreshBilling();

  return useMutation<IPaymentOrder, IApiError, number>({ mutationFn: mockPayOrderRequest, onSuccess: refresh });
};

export const useCreatePlanMutation = () => {
  const refresh = useRefreshBilling();

  return useMutation<IPlan, IApiError, ICreatePlanBody>({ mutationFn: createPlanRequest, onSuccess: refresh });
};

export const useUpdatePlanMutation = () => {
  const refresh = useRefreshBilling();

  return useMutation<IPlan, IApiError, { id: string; body: IUpdatePlanBody }>({
    mutationFn: updatePlanRequest,
    onSuccess: refresh,
  });
};

export const useActivateOrderMutation = () => {
  const refresh = useRefreshBilling();

  return useMutation<IAdminPaymentOrder, IApiError, number>({ mutationFn: activateOrderRequest, onSuccess: refresh });
};
