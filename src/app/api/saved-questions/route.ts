import type { NextRequest } from 'next/server';

import { savedListQuerySchema, saveQuestionSchema } from '@/api/saved/schema';
import { HttpStatus } from '@/enums/enum';
import { requireProfile } from '@/lib/server/auth';
import { listSavedQuestions, saveBankQuestion, saveInterviewQuestion } from '@/lib/server/saved-questions';
import { createApiErrorResponse } from '@/utils/api-error';

/** One page of the signed-in user's saved questions, newest first. */
export async function GET(req: NextRequest) {
  try {
    const profile = await requireProfile();
    const query = savedListQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));

    if (!query.success) {
      return Response.json({ message: query.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await listSavedQuestions(profile.id, query.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch saved questions');
  }
}

/** Save a bank question or an interviewer question of one of the user's interviews. Idempotent. */
export async function POST(req: NextRequest) {
  try {
    const profile = await requireProfile();
    const body = saveQuestionSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    const { questionId, messageId } = body.data;
    const saved = questionId
      ? await saveBankQuestion(profile.id, questionId)
      : await saveInterviewQuestion(profile.id, messageId as string);

    return Response.json(saved, { status: HttpStatus.CREATED });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to save the question');
  }
}
