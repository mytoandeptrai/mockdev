import { buildRoute } from '@/constants/routes';
import { requestInternal } from '../axios';
import { BILLING_KEYS } from './keys';
import type {
  IAdminOrderListParams,
  IAdminOrderListResponse,
  IAdminPaymentOrder,
  ICreateOrderBody,
  ICreatePlanBody,
  IEntitlement,
  IPaymentOrder,
  IPlan,
  IUpdatePlanBody,
} from './type';

export const getPlansRequest = async (): Promise<IPlan[]> =>
  (await requestInternal.get<IPlan[]>(BILLING_KEYS.PLANS)).data;

export const getEntitlementRequest = async (): Promise<IEntitlement> =>
  (await requestInternal.get<IEntitlement>(BILLING_KEYS.ME)).data;

export const getOrdersRequest = async (): Promise<IPaymentOrder[]> =>
  (await requestInternal.get<IPaymentOrder[]>(BILLING_KEYS.ORDERS)).data;

export const getOrderRequest = async (code: number): Promise<IPaymentOrder> =>
  (await requestInternal.get<IPaymentOrder>(buildRoute(BILLING_KEYS.ORDER, { code }))).data;

export const createOrderRequest = async (body: ICreateOrderBody): Promise<IPaymentOrder> =>
  (await requestInternal.post<IPaymentOrder>(BILLING_KEYS.ORDERS, body)).data;

export const cancelOrderRequest = async (code: number): Promise<IPaymentOrder> =>
  (await requestInternal.post<IPaymentOrder>(buildRoute(BILLING_KEYS.ORDER_CANCEL, { code }))).data;

export const mockPayOrderRequest = async (code: number): Promise<IPaymentOrder> =>
  (await requestInternal.post<IPaymentOrder>(buildRoute(BILLING_KEYS.ORDER_MOCK_PAY, { code }))).data;

export const getAdminPlansRequest = async (): Promise<IPlan[]> =>
  (await requestInternal.get<IPlan[]>(BILLING_KEYS.ADMIN_PLANS)).data;

export const createPlanRequest = async (body: ICreatePlanBody): Promise<IPlan> =>
  (await requestInternal.post<IPlan>(BILLING_KEYS.ADMIN_PLANS, body)).data;

export const updatePlanRequest = async ({ id, body }: { id: string; body: IUpdatePlanBody }): Promise<IPlan> =>
  (await requestInternal.patch<IPlan>(buildRoute(BILLING_KEYS.ADMIN_PLAN, { id }), body)).data;

export const getAdminOrdersRequest = async (params: IAdminOrderListParams): Promise<IAdminOrderListResponse> =>
  (await requestInternal.get<IAdminOrderListResponse>(BILLING_KEYS.ADMIN_ORDERS, { params })).data;

export const activateOrderRequest = async (code: number): Promise<IAdminPaymentOrder> =>
  (await requestInternal.post<IAdminPaymentOrder>(buildRoute(BILLING_KEYS.ADMIN_ORDER_ACTIVATE, { code }))).data;
