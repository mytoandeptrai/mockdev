import type { z } from 'zod';

import type {
  adminOrderListQuerySchema,
  BILLING_CYCLES,
  createOrderSchema,
  createPlanSchema,
  PAYMENT_STATUSES,
  updatePlanSchema,
} from './schema';

export type TBillingCycle = (typeof BILLING_CYCLES)[number];
export type TPaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type TUsageKind = 'INTERVIEW' | 'CV';

export interface IPlan {
  id: string;
  code: string;
  name: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  interviewsPerPeriod: number;
  cvPerPeriod: number;
  interviewsPerDay: number | null;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface IUsageCounter {
  used: number;
  /** `null` = unlimited. */
  limit: number | null;
}

/** What the signed-in user may still do in the current period. */
export interface IEntitlement {
  planId: string;
  planCode: string;
  planName: string;
  isPaid: boolean;
  /** Admins are never limited. */
  isUnlimited: boolean;
  cycle: TBillingCycle | null;
  /** When the paid term ends; `null` on the free plan. */
  expiresAt: string | null;
  /** When the allowance is refilled. */
  periodEndsAt: string;
  interviews: IUsageCounter;
  cv: IUsageCounter;
  interviewsToday: IUsageCounter;
  /** Whether plans can be bought right now, and whether payments are simulated. */
  paymentOpen: boolean;
  paymentMock: boolean;
}

export interface IPaymentOrder {
  orderCode: number;
  status: TPaymentStatus;
  amount: number;
  cycle: TBillingCycle;
  planName: string;
  checkoutUrl: string | null;
  transfer: {
    qrCode: string;
    bin: string;
    accountNumber: string;
    accountName: string;
    description: string;
  } | null;
  mock: boolean;
  expiresAt: string;
  createdAt: string;
  paidAt: string | null;
}

export interface IAdminPaymentOrder extends IPaymentOrder {
  user: { id: string; email: string; fullName: string | null };
  amountPaid: number | null;
  reference: string | null;
  note: string | null;
}

export interface IAdminOrderListResponse {
  items: IAdminPaymentOrder[];
  total: number;
  page: number;
  pageSize: number;
  /** VND of every paid order. */
  revenue: number;
}

export type ICreateOrderBody = z.infer<typeof createOrderSchema>;
export type ICreatePlanBody = z.input<typeof createPlanSchema>;
export type IUpdatePlanBody = z.input<typeof updatePlanSchema>;
export type IAdminOrderListParams = Partial<z.input<typeof adminOrderListQuerySchema>>;
