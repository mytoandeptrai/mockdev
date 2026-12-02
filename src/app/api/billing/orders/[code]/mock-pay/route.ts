import { requireProfile } from '@/lib/server/auth';
import { mockPayOrder } from '@/lib/server/billing/orders';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ code: string }> };

/** Simulate a successful payment. Answers 404 unless payments are mocked. */
export async function POST(_req: Request, { params }: Context) {
  try {
    const profile = await requireProfile();

    return Response.json(await mockPayOrder(profile.id, Number((await params).code)));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to simulate the payment');
  }
}
