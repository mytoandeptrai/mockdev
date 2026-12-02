import type { NextRequest } from 'next/server';

import { hintRequestSchema } from '@/api/interview/schema';
import { HttpStatus } from '@/enums/enum';
import { requireProfile } from '@/lib/server/auth';
import { getOwnedSession, requestHint, serializeSession } from '@/lib/server/interview';
import { createApiErrorResponse } from '@/utils/api-error';

export const maxDuration = 300;

/** Outline for the interviewer's current question, once per question (the whole session is returned). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireProfile();
    const body = hintRequestSchema.safeParse(await req.json().catch(() => ({})));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    const session = await getOwnedSession((await params).id, profile.id);

    return Response.json(serializeSession(await requestHint(session, body.data.locale)));
  } catch (error) {
    return createApiErrorResponse(error, 'The hint could not be generated');
  }
}
