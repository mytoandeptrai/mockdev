import { z } from 'zod';

export const BILLING_CYCLES = ['MONTHLY', 'YEARLY'] as const;
export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'CANCELLED', 'EXPIRED', 'FAILED'] as const;

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

/** Body of `POST /api/billing/orders`. */
export const createOrderSchema = z.object({ planId: z.uuid(), cycle: z.enum(BILLING_CYCLES) });

const price = z.coerce.number().int().min(0).max(100_000_000);
const allowance = z.coerce.number().int().min(0).max(100_000);

const planFields = {
  name: z.string().trim().min(1).max(40),
  description: z.string().trim().max(200).default(''),
  priceMonthly: price,
  priceYearly: price,
  interviewsPerPeriod: allowance,
  cvPerPeriod: allowance,
  /** `null` = no daily cap. */
  interviewsPerDay: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1000).nullable().default(null)),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
};

/** Body of `POST /api/admin/plans`. */
export const createPlanSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]{2,20}$/),
  ...planFields,
});

/** Body of `PATCH /api/admin/plans/:id`. */
export const updatePlanSchema = z.object(planFields);

/** Query of `GET /api/admin/orders`. */
export const adminOrderListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  status: z.preprocess(emptyToUndefined, z.enum(PAYMENT_STATUSES).optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
});
