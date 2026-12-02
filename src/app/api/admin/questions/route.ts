import type { NextRequest } from 'next/server';

import { questionBodySchema, questionListQuerySchema } from '@/api/questions/schema';
import { HttpStatus } from '@/enums/enum';
import { requireAdmin } from '@/lib/server/auth';
import { hashTitle } from '@/lib/server/ingestion/normalize';
import { prisma } from '@/lib/server/prisma';
import { listQuestions, serializeQuestion } from '@/lib/server/questions';
import { createApiErrorResponse } from '@/utils/api-error';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const query = questionListQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));

    if (!query.success) {
      return Response.json({ message: query.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await listQuestions(query.data, { adminView: true }));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch questions');
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = questionBodySchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    const contentHash = hashTitle(body.data.title);

    if (await prisma.question.findUnique({ where: { contentHash }, select: { id: true } })) {
      return Response.json(
        { message: 'A question with this title already exists', code: 'duplicate_title' },
        { status: HttpStatus.CONFLICT }
      );
    }

    const question = await prisma.question.create({ data: { ...body.data, contentHash } });

    return Response.json(serializeQuestion(question), { status: HttpStatus.CREATED });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to create the question');
  }
}
