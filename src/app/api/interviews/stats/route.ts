import { InterviewStatus } from '@/generated/prisma/enums';
import { requireProfile } from '@/lib/server/auth';
import { averageOverallScore } from '@/lib/server/interview';
import { prisma } from '@/lib/server/prisma';
import { createApiErrorResponse } from '@/utils/api-error';

/** Totals over every interview of the signed-in user (the history list only returns the latest ones). */
export async function GET() {
  try {
    const profile = await requireProfile();
    const where = { userId: profile.id };
    const [total, completed] = await Promise.all([
      prisma.interviewSession.count({ where }),
      prisma.interviewSession.findMany({
        where: { ...where, status: InterviewStatus.COMPLETED },
        select: { feedback: true },
      }),
    ]);

    return Response.json({
      total,
      completed: completed.length,
      averageScore: averageOverallScore(completed.map(({ feedback }) => feedback)),
    });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch interview stats');
  }
}
