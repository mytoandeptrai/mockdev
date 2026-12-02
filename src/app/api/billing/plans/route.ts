import { requireProfile } from '@/lib/server/auth';
import { listPlans } from '@/lib/server/billing/entitlements';
import { createApiErrorResponse } from '@/utils/api-error';

/** Plans on sale, cheapest first. */
export async function GET() {
  try {
    await requireProfile();

    return Response.json(await listPlans());
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the plans');
  }
}
