import { requireAdmin } from '@/lib/server/auth';
import { getSessionForAdmin } from '@/lib/server/interview';
import { createApiErrorResponse } from '@/utils/api-error';

/** Any user's interview with its transcript and feedback (admin only, read-only). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();

    return Response.json(await getSessionForAdmin((await params).id));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the interview');
  }
}
