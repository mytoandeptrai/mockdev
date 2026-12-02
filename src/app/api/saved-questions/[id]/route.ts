import type { NextRequest } from 'next/server';

import { updateSavedQuestionSchema } from '@/api/saved/schema';
import { HttpStatus } from '@/enums/enum';
import { requireProfile } from '@/lib/server/auth';
import { deleteSavedQuestion, getSavedQuestion, updateSavedQuestion } from '@/lib/server/saved-questions';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Context) {
  try {
    const profile = await requireProfile();

    return Response.json(await getSavedQuestion((await params).id, profile.id));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the saved question');
  }
}

/** Update the private note and/or the study status of a saved question. */
export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    const profile = await requireProfile();
    const body = updateSavedQuestionSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await updateSavedQuestion((await params).id, profile.id, body.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to update the saved question');
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  try {
    const profile = await requireProfile();

    await deleteSavedQuestion((await params).id, profile.id);

    return new Response(null, { status: 204 });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to remove the saved question');
  }
}
