import type { NextRequest } from 'next/server';

import { reorderAiProvidersSchema } from '@/api/ai-providers/schema';
import { HttpStatus } from '@/enums/enum';
import { reorderAiProviders } from '@/lib/server/ai-providers';
import { requireAdmin } from '@/lib/server/auth';
import { createApiErrorResponse } from '@/utils/api-error';

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin();

    const body = reorderAiProvidersSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await reorderAiProviders(body.data.ids));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to reorder the AI providers');
  }
}
