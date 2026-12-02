import { requireProfile } from '@/lib/server/auth';
import { getInterviewStats } from '@/lib/server/interview';
import { createApiErrorResponse } from '@/utils/api-error';

/** Totals and score trend over all of the signed-in user's interviews. */
export async function GET() {
  try {
    const profile = await requireProfile();

    return Response.json(await getInterviewStats(profile.id));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch interview stats');
  }
}
