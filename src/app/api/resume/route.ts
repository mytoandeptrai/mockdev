import { Prisma } from '@/generated/prisma/client';
import { requireProfile } from '@/lib/server/auth';
import { prisma } from '@/lib/server/prisma';
import { serializeResume } from '@/lib/server/resume';
import { createApiErrorResponse } from '@/utils/api-error';

/** The most recent analysed CV of the signed-in user (`null` when there is none). */
export async function GET() {
  try {
    const profile = await requireProfile();
    const resume = await prisma.resume.findFirst({
      where: { userId: profile.id, parsedData: { not: Prisma.DbNull } },
      orderBy: { createdAt: 'desc' },
    });

    return Response.json(resume ? serializeResume(resume) : null);
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the resume');
  }
}
