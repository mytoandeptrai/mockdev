import { z } from 'zod';

import { BILLING_CYCLES } from '@/api/billing/schema';

export const USER_ROLES = ['USER', 'ADMIN'] as const;
export const USER_STATES = ['ACTIVE', 'BLOCKED'] as const;

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

/** Query of `GET /api/admin/users`. */
export const adminUserListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  role: z.preprocess(emptyToUndefined, z.enum(USER_ROLES).optional()),
  state: z.preprocess(emptyToUndefined, z.enum(USER_STATES).optional()),
  /** Users whose plan right now is this one (the default plan = users without a running paid term). */
  planId: z.preprocess(emptyToUndefined, z.uuid().optional()),
});

/** Body of `PATCH /api/admin/users/:id`. */
export const updateAdminUserSchema = z
  .object({ role: z.enum(USER_ROLES).optional(), blocked: z.boolean().optional() })
  .refine(({ role, blocked }) => role !== undefined || blocked !== undefined, { error: 'Nothing to update' });

/** Body of `PUT /api/admin/users/:id/plan`: the plan starts now, for one month or one year. */
export const assignUserPlanSchema = z.object({ planId: z.uuid(), cycle: z.enum(BILLING_CYCLES) });
