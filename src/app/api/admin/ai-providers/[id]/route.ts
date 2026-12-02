import type { NextRequest } from 'next/server';

import { updateAiProviderSchema } from '@/api/ai-providers/schema';
import { HttpStatus } from '@/enums/enum';
import { deleteAiProvider, updateAiProvider } from '@/lib/server/ai-providers';
import { requireAdmin } from '@/lib/server/auth';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    await requireAdmin();

    const body = updateAiProviderSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await updateAiProvider((await params).id, body.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to update the AI provider');
  }
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  try {
    await requireAdmin();

    return Response.json(await deleteAiProvider((await params).id));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to delete the AI provider');
  }
}
