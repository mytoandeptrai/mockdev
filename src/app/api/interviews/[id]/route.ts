import { requireProfile } from '@/lib/server/auth';
import { deleteOwnedSession, getOwnedSession, serializeSession } from '@/lib/server/interview';
import { createApiErrorResponse } from '@/utils/api-error';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireProfile();

    return Response.json(serializeSession(await getOwnedSession((await params).id, profile.id)));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the interview');
  }
}

/** Remove one of the signed-in user's interviews from their history. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireProfile();

    await deleteOwnedSession((await params).id, profile.id);

    return new Response(null, { status: 204 });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to delete the interview');
  }
}
