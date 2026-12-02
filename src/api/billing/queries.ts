import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { billingQueryKeys } from './keys';
import {
  getAdminOrdersRequest,
  getAdminPlansRequest,
  getEntitlementRequest,
  getOrderRequest,
  getOrdersRequest,
  getPlansRequest,
} from './requests';
import type { IAdminOrderListParams, IAdminOrderListResponse, IEntitlement, IPaymentOrder, IPlan } from './type';

const ORDER_POLL_MS = 3000;

export const usePlansQuery = () =>
  useQuery<IPlan[], IApiError>({ queryKey: billingQueryKeys.plans(), queryFn: getPlansRequest, refetchOnMount: true });

// Usage changes on other pages (starting an interview, analysing a CV), so refetch whenever it is shown again.
export const useEntitlementQuery = () =>
  useQuery<IEntitlement, IApiError>({
    queryKey: billingQueryKeys.me(),
    queryFn: getEntitlementRequest,
    refetchOnMount: true,
  });

export const useOrdersQuery = () =>
  useQuery<IPaymentOrder[], IApiError>({
    queryKey: billingQueryKeys.orders(),
    queryFn: getOrdersRequest,
    refetchOnMount: true,
  });

/** One payment, polled while it is still waiting for the money. */
export const useOrderQuery = (code: number | null) =>
  useQuery<IPaymentOrder, IApiError>({
    queryKey: billingQueryKeys.order(code ?? 0),
    queryFn: () => getOrderRequest(code as number),
    enabled: code !== null,
    refetchInterval: ({ state }) => (state.data?.status === 'PENDING' ? ORDER_POLL_MS : false),
  });

export const useAdminPlansQuery = () =>
  useQuery<IPlan[], IApiError>({
    queryKey: billingQueryKeys.adminPlans(),
    queryFn: getAdminPlansRequest,
    refetchOnMount: true,
  });

export const useAdminOrdersQuery = (params: IAdminOrderListParams) =>
  useQuery<IAdminOrderListResponse, IApiError>({
    queryKey: billingQueryKeys.adminOrders(params),
    queryFn: () => getAdminOrdersRequest(params),
    placeholderData: keepPreviousData,
    refetchOnMount: true,
  });
