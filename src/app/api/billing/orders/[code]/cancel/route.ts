import { requireProfile } from '@/lib/server/auth';
import { cancelOrder } from '@/lib/server/billing/orders';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ code: string }> };

/** Close a payment the user no longer wants. */
export async function POST(_req: Request, { params }: Context) {
  try {
    const profile = await requireProfile();

    return Response.json(await cancelOrder(profile.id, Number((await params).code)));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to cancel the payment');
  }
}
