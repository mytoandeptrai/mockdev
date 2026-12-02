import { requireProfile } from '@/lib/server/auth';
import { getOwnedSession, serializeSession } from '@/lib/server/interview';
import { createApiErrorResponse } from '@/utils/api-error';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireProfile();

    return Response.json(serializeSession(await getOwnedSession((await params).id, profile.id)));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the interview');
  }
}
