import type { NextRequest } from 'next/server';

import { createOrderSchema } from '@/api/billing/schema';
import { HttpStatus } from '@/enums/enum';
import { requireProfile } from '@/lib/server/auth';
import { createOrder, listOrders } from '@/lib/server/billing/orders';
import { createApiErrorResponse } from '@/utils/api-error';

/** The signed-in user's latest payments. */
export async function GET() {
  try {
    const profile = await requireProfile();

    return Response.json(await listOrders(profile.id));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the payments');
  }
}

/** Open a payment for a plan. The price is read from the plan, never from the request. */
export async function POST(req: NextRequest) {
  try {
    const profile = await requireProfile();
    const body = createOrderSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await createOrder(profile.id, body.data), { status: HttpStatus.CREATED });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to create the payment');
  }
}
