import type { NextRequest } from 'next/server';

import { questionListQuerySchema } from '@/api/questions/schema';
import { HttpStatus } from '@/enums/enum';
import { requireProfile } from '@/lib/server/auth';
import { listQuestions } from '@/lib/server/questions';
import { createApiErrorResponse } from '@/utils/api-error';

export async function GET(req: NextRequest) {
  try {
    await requireProfile();

    const query = questionListQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));

    if (!query.success) {
      return Response.json({ message: query.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await listQuestions(query.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch questions');
  }
}
