import type { NextRequest } from 'next/server';

import { getProviderForTest } from '@/lib/server/ai-providers';
import { requireAdmin } from '@/lib/server/auth';
import { testProvider } from '@/lib/server/llm';
import { createApiErrorResponse } from '@/utils/api-error';

export const maxDuration = 30;

/** Send one tiny completion to the provider and report whether it answered. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();

    return Response.json(await testProvider(await getProviderForTest((await params).id)));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to test the AI provider');
  }
}
