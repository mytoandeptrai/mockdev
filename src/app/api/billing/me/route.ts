import { requireProfile } from '@/lib/server/auth';
import { getEntitlement } from '@/lib/server/billing/entitlements';
import { createApiErrorResponse } from '@/utils/api-error';

/** The signed-in user's plan and what is left of its allowance. */
export async function GET() {
  try {
    return Response.json(await getEntitlement(await requireProfile()));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the plan');
  }
}
