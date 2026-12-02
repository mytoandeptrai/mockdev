import { requireProfile } from '@/lib/server/auth';
import { listSavedRefs } from '@/lib/server/saved-questions';
import { createApiErrorResponse } from '@/utils/api-error';

/** Which bank questions and interviewer messages the signed-in user already saved. */
export async function GET() {
  try {
    const profile = await requireProfile();

    return Response.json(await listSavedRefs(profile.id));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch saved questions');
  }
}
