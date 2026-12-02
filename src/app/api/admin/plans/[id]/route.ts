import type { NextRequest } from 'next/server';

import { updatePlanSchema } from '@/api/billing/schema';
import { HttpStatus } from '@/enums/enum';
import { requireAdmin } from '@/lib/server/auth';
import { updatePlan } from '@/lib/server/billing/entitlements';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ id: string }> };

/** Change the price, allowance or availability of a plan. */
export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    await requireAdmin();

    const body = updatePlanSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await updatePlan((await params).id, body.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to update the plan');
  }
}
