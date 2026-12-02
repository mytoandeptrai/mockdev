import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { questionPatchSchema } from '@/api/questions/schema';
import { HttpStatus } from '@/enums/enum';
import { requireAdmin } from '@/lib/server/auth';
import { hashTitle } from '@/lib/server/ingestion/normalize';
import { prisma } from '@/lib/server/prisma';
import { serializeQuestion } from '@/lib/server/questions';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ id: string }> };

const notFound = () => Response.json({ message: 'Question not found' }, { status: HttpStatus.NOT_FOUND });

const findQuestion = async ({ params }: Context) => {
  const id = z.uuid().safeParse((await params).id);

  return id.success ? prisma.question.findUnique({ where: { id: id.data } }) : null;
};

export async function GET(_req: NextRequest, context: Context) {
  try {
    await requireAdmin();

    const question = await findQuestion(context);

    return question ? Response.json(serializeQuestion(question)) : notFound();
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the question');
  }
}

export async function PATCH(req: NextRequest, context: Context) {
  try {
    await requireAdmin();

    const existing = await findQuestion(context);

    if (!existing) return notFound();

    const body = questionPatchSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    const { data } = body;
    const contentHash = typeof data.title === 'string' ? hashTitle(data.title) : undefined;

    if (contentHash && contentHash !== existing.contentHash) {
      if (await prisma.question.findUnique({ where: { contentHash }, select: { id: true } })) {
        return Response.json(
          { message: 'A question with this title already exists', code: 'duplicate_title' },
          { status: HttpStatus.CONFLICT }
        );
      }
    }

    const question = await prisma.question.update({ where: { id: existing.id }, data: { ...data, contentHash } });

    return Response.json(serializeQuestion(question));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to update the question');
  }
}

export async function DELETE(_req: NextRequest, context: Context) {
  try {
    await requireAdmin();

    const existing = await findQuestion(context);

    if (!existing) return notFound();

    await prisma.question.delete({ where: { id: existing.id } });

    return new Response(null, { status: HttpStatus.NO_CONTENT });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to delete the question');
  }
}
