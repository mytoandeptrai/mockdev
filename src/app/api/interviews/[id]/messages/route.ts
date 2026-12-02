import type { NextRequest } from 'next/server';

import { sendMessageSchema } from '@/api/interview/schema';
import { HttpStatus } from '@/enums/enum';
import { requireProfile } from '@/lib/server/auth';
import { advanceInterview, getOwnedSession, serializeSession } from '@/lib/server/interview';
import { createApiErrorResponse } from '@/utils/api-error';

export const maxDuration = 300;

/** One exchange: the candidate's answer in, the interviewer's next turn out (the whole session is returned). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireProfile();
    const body = sendMessageSchema.safeParse(await req.json().catch(() => ({})));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    const session = await getOwnedSession((await params).id, profile.id);

    return Response.json(serializeSession(await advanceInterview(session, body.data.content, body.data.locale)));
  } catch (error) {
    return createApiErrorResponse(error, 'The interviewer could not answer');
  }
}
