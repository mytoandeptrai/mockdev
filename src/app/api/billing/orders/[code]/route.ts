import { requireProfile } from '@/lib/server/auth';
import { getOrder } from '@/lib/server/billing/orders';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ code: string }> };

/** Status of one of the user's payments, refreshed from the gateway while it is open. */
export async function GET(_req: Request, { params }: Context) {
  try {
    const profile = await requireProfile();

    return Response.json(await getOrder(profile.id, Number((await params).code)));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the payment');
  }
}
