import { requireAdmin } from '@/lib/server/auth';
import { activateOrder } from '@/lib/server/billing/orders';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ code: string }> };

/** Confirm an order by hand and start its plan. */
export async function POST(_req: Request, { params }: Context) {
  try {
    const admin = await requireAdmin();

    return Response.json(await activateOrder(Number((await params).code), admin.email));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to confirm the payment');
  }
}
