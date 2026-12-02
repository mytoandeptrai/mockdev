import type { NextRequest } from 'next/server';

import { createInterviewSchema, interviewListQuerySchema } from '@/api/interview/schema';
import { HttpStatus } from '@/enums/enum';
import { QuestionStatus, UsageKind } from '@/generated/prisma/enums';
import { requireProfile } from '@/lib/server/auth';
import { attachUsage, consumeUsage, refundUsage } from '@/lib/server/billing/entitlements';
import { getOwnedSession, listInterviews, serializeSession } from '@/lib/server/interview';
import { prisma } from '@/lib/server/prisma';
import { getPracticeSource } from '@/lib/server/saved-questions';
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

    const { resumeId, savedQuestionId, questionId: _bankQuestionId, jobDescription, jobMatch, ...data } = body.data;
    // A saved bank question is practised as that question; a saved interview question by its text.
    const practice = savedQuestionId ? await getPracticeSource(savedQuestionId, profile.id) : null;
    const questionId = practice ? practice.questionId : body.data.questionId;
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

    // Charged once, here: a session that exists always runs to the end, feedback included.
    const usageId = await consumeUsage(profile, UsageKind.INTERVIEW);
    const created = await prisma.interviewSession
      .create({
        data: {
          ...data,
          userId: profile.id,
          resumeId: resume?.id,
          questionId: question?.id,
          practicePrompt: practice && !question ? practice.prompt.slice(0, 4000) : null,
          jobDescription: jobDescription ?? null,
          // A match without its job description means nothing.
          jobMatch: jobDescription && jobMatch ? jobMatch : undefined,
        },
      })
      .catch(async (error) => {
        await refundUsage(usageId);
        throw error;
      });

    await attachUsage(usageId, created.id);

    return Response.json(serializeSession(await getOwnedSession(created.id, profile.id)), {
      status: HttpStatus.CREATED,
    });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to create the interview');
  }
}
