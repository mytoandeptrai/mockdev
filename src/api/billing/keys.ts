import type { IAdminOrderListParams } from './type';

/** BFF paths (relative to `/api`). */
export const BILLING_KEYS = {
  PLANS: '/billing/plans',
  ME: '/billing/me',
  ORDERS: '/billing/orders',
  ORDER: '/billing/orders/:code',
  ORDER_CANCEL: '/billing/orders/:code/cancel',
  ORDER_MOCK_PAY: '/billing/orders/:code/mock-pay',
  ADMIN_PLANS: '/admin/plans',
  ADMIN_PLAN: '/admin/plans/:id',
  ADMIN_ORDERS: '/admin/orders',
  ADMIN_ORDER_ACTIVATE: '/admin/orders/:code/activate',
} as const;

export const billingQueryKeys = {
  all: ['billing'] as const,
  plans: () => [...billingQueryKeys.all, 'plans'] as const,
  me: () => [...billingQueryKeys.all, 'me'] as const,
  orders: () => [...billingQueryKeys.all, 'orders'] as const,
  order: (code: number) => [...billingQueryKeys.all, 'order', code] as const,
  adminPlans: () => [...billingQueryKeys.all, 'admin-plans'] as const,
  adminOrders: (params: IAdminOrderListParams) => [...billingQueryKeys.all, 'admin-orders', params] as const,
};

/** `code` of a BFF error body, e.g. `quota_period`, `quota_day`, `payment_closed`. */
export const getApiErrorCode = (error: { details?: unknown } | null | undefined) =>
  (error?.details as { code?: string } | undefined)?.code;

export const QUOTA_ERROR_CODES = ['quota_period', 'quota_day'] as const;
export type TQuotaErrorCode = (typeof QUOTA_ERROR_CODES)[number];

export const getQuotaErrorCode = (error: { details?: unknown } | null | undefined) =>
  QUOTA_ERROR_CODES.find((code) => code === getApiErrorCode(error)) ?? null;
