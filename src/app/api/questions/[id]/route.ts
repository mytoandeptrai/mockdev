import { z } from 'zod';

import { HttpStatus } from '@/enums/enum';
import { QuestionStatus } from '@/generated/prisma/enums';
import { requireProfile } from '@/lib/server/auth';
import { prisma } from '@/lib/server/prisma';
import { serializeQuestion } from '@/lib/server/questions';
import { createApiErrorResponse } from '@/utils/api-error';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireProfile();

    const id = z.uuid().safeParse((await params).id);
    const question = id.success
      ? await prisma.question.findFirst({ where: { id: id.data, status: QuestionStatus.APPROVED } })
      : null;

    if (!question) return Response.json({ message: 'Question not found' }, { status: HttpStatus.NOT_FOUND });

    return Response.json(serializeQuestion(question));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the question');
  }
}
