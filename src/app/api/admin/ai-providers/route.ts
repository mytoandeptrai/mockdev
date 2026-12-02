import type { NextRequest } from 'next/server';

import { createAiProviderSchema } from '@/api/ai-providers/schema';
import { HttpStatus } from '@/enums/enum';
import { createAiProvider, listAiProviders } from '@/lib/server/ai-providers';
import { requireAdmin } from '@/lib/server/auth';
import { createApiErrorResponse } from '@/utils/api-error';

/** The LLM providers in the order they are tried. Keys are masked. */
export async function GET() {
  try {
    await requireAdmin();

    return Response.json(await listAiProviders());
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to load the AI providers');
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = createAiProviderSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await createAiProvider(body.data), { status: HttpStatus.CREATED });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to add the AI provider');
  }
}
