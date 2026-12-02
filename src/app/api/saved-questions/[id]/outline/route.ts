import type { NextRequest } from 'next/server';

import { savedOutlineRequestSchema } from '@/api/saved/schema';
import { HttpStatus } from '@/enums/enum';
import { requireProfile } from '@/lib/server/auth';
import { generateSavedOutline } from '@/lib/server/saved-questions';
import { createApiErrorResponse } from '@/utils/api-error';

export const maxDuration = 300;

/** Write the study outline of a saved interview question (once; available when the interview is over). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireProfile();
    const body = savedOutlineRequestSchema.safeParse(await req.json().catch(() => ({})));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await generateSavedOutline((await params).id, profile.id, body.data.locale));
  } catch (error) {
    return createApiErrorResponse(error, 'The outline could not be generated');
  }
}
