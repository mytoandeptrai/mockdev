import type { NextRequest } from 'next/server';

import { createPlanSchema } from '@/api/billing/schema';
import { HttpStatus } from '@/enums/enum';
import { requireAdmin } from '@/lib/server/auth';
import { createPlan, listPlans } from '@/lib/server/billing/entitlements';
import { createApiErrorResponse } from '@/utils/api-error';

/** Every plan, including the ones taken off sale. */
export async function GET() {
  try {
    await requireAdmin();

    return Response.json(await listPlans({ includeInactive: true }));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the plans');
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = createPlanSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await createPlan(body.data), { status: HttpStatus.CREATED });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to create the plan');
  }
}
