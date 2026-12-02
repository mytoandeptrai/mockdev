import type { z } from 'zod';

import type { IEntitlement, TBillingCycle, TPaymentStatus } from '@/api/billing/type';
import type { IInterviewSummary } from '@/api/interview/type';
import type { adminUserListQuerySchema, assignUserPlanSchema, updateAdminUserSchema, USER_ROLES } from './schema';

export type TUserRole = (typeof USER_ROLES)[number];
export type IAdminUserListParams = Partial<z.input<typeof adminUserListQuerySchema>>;
export type IUpdateAdminUserBody = z.input<typeof updateAdminUserSchema>;
export type IAssignUserPlanBody = z.input<typeof assignUserPlanSchema>;

export interface IAdminUser {
  id: string;
  email: string;
  fullName: string | null;
  role: TUserRole;
  blockedAt: string | null;
  createdAt: string;
  interviewCount: number;
  plan: {
    id: string;
    name: string;
    isPaid: boolean;
    cycle: TBillingCycle | null;
    /** End of the running paid term; `null` on the default plan. */
    expiresAt: string | null;
  };
}

export interface IAdminUserListResponse {
  items: IAdminUser[];
  total: number;
  page: number;
  pageSize: number;
}

export interface IAdminUserOrder {
  orderCode: number;
  planName: string;
  cycle: TBillingCycle;
  amount: number;
  status: TPaymentStatus;
  createdAt: string;
}

export interface IAdminUserTerm {
  id: string;
  planName: string;
  cycle: TBillingCycle;
  startsAt: string;
  expiresAt: string;
  /** No payment behind it: an admin granted it. */
  isGranted: boolean;
}

export interface IAdminUserDetail extends IAdminUser {
  entitlement: IEntitlement;
  savedQuestionCount: number;
  resumeCount: number;
  /** Newest first, capped. */
  interviews: IInterviewSummary[];
  orders: IAdminUserOrder[];
  /** Paid or granted terms that have not ended yet, in the order they run. */
  terms: IAdminUserTerm[];
}
