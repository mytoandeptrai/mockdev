import type { NextRequest } from 'next/server';

import { getAiUsage, parseAiUsageDays } from '@/lib/server/ai-usage';
import { requireAdmin } from '@/lib/server/auth';
import { createApiErrorResponse } from '@/utils/api-error';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    return Response.json(await getAiUsage(parseAiUsageDays(req.nextUrl.searchParams.get('days'))));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to load the AI usage');
  }
}
