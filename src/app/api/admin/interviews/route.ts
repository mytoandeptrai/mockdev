import type { NextRequest } from 'next/server';

import { interviewListQuerySchema } from '@/api/interview/schema';
import { HttpStatus } from '@/enums/enum';
import { requireAdmin } from '@/lib/server/auth';
import { listAllInterviews } from '@/lib/server/interview';
import { createApiErrorResponse } from '@/utils/api-error';

/** Every user's interviews, newest first (admin only). */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const query = interviewListQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));

    if (!query.success) {
      return Response.json({ message: query.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await listAllInterviews(query.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch interviews');
  }
}
