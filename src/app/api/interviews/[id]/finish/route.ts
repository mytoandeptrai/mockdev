import type { NextRequest } from 'next/server';

import { requireProfile } from '@/lib/server/auth';
import { finishInterview, getOwnedSession, serializeSession } from '@/lib/server/interview';
import { createApiErrorResponse } from '@/utils/api-error';

export const maxDuration = 300;

/** Wrap-up: generate the rubric feedback from the transcript and complete the session. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireProfile();
    const { locale } = (await req.json().catch(() => ({}))) as { locale?: string };
    const session = await getOwnedSession((await params).id, profile.id);

    return Response.json(serializeSession(await finishInterview(session, String(locale ?? 'en').slice(0, 5))));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to generate the feedback');
  }
}
