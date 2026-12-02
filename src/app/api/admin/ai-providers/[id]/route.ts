import type { NextRequest } from 'next/server';

import { aiProviderPricesSchema, updateAiProviderSchema } from '@/api/ai-providers/schema';
import { HttpStatus } from '@/enums/enum';
import {
  deleteAiProvider,
  isEnvProviderId,
  updateAiProvider,
  updateEnvProviderPrices,
} from '@/lib/server/ai-providers';
import { requireAdmin } from '@/lib/server/auth';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    await requireAdmin();

    const { id } = await params;
    const json: unknown = await req.json().catch(() => null);

    // Environment providers are configured by the deployment; only their prices are stored here.
    if (isEnvProviderId(id)) {
      const prices = aiProviderPricesSchema.safeParse(json);

      if (!prices.success) {
        return Response.json({ message: prices.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
      }

      return Response.json(await updateEnvProviderPrices(id, prices.data));
    }

    const body = updateAiProviderSchema.safeParse(json);

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await updateAiProvider(id, body.data));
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
