import type { NextRequest } from 'next/server';

import { createInterviewSchema, interviewListQuerySchema } from '@/api/interview/schema';
import { HttpStatus } from '@/enums/enum';
import { QuestionStatus } from '@/generated/prisma/enums';
import { requireProfile } from '@/lib/server/auth';
import { getOwnedSession, listInterviews, serializeSession } from '@/lib/server/interview';
import { prisma } from '@/lib/server/prisma';
import { createApiErrorResponse } from '@/utils/api-error';

/** One page of the signed-in user's interviews, newest first. */
export async function GET(req: NextRequest) {
  try {
    const profile = await requireProfile();
    const query = interviewListQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));

    if (!query.success) {
      return Response.json({ message: query.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await listInterviews(profile.id, query.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch interviews');
  }
}

export async function POST(req: NextRequest) {
  try {
    const profile = await requireProfile();
    const body = createInterviewSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    const { resumeId, questionId, ...data } = body.data;
    // Only link a CV the user owns and a question learners may see.
    const [resume, question] = await Promise.all([
      resumeId ? prisma.resume.findFirst({ where: { id: resumeId, userId: profile.id }, select: { id: true } }) : null,
      questionId
        ? prisma.question.findFirst({
            where: { id: questionId, status: QuestionStatus.APPROVED },
            select: { id: true },
          })
        : null,
    ]);

    if ((resumeId && !resume) || (questionId && !question)) {
      return Response.json({ message: 'Resume or question not found' }, { status: HttpStatus.NOT_FOUND });
    }

    const created = await prisma.interviewSession.create({
      data: { ...data, userId: profile.id, resumeId: resume?.id, questionId: question?.id },
    });

    return Response.json(serializeSession(await getOwnedSession(created.id, profile.id)), {
      status: HttpStatus.CREATED,
    });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to create the interview');
  }
}
