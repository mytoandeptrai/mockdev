import type { NextRequest } from 'next/server';

import { appSettingsSchema } from '@/api/settings/schema';
import { HttpStatus } from '@/enums/enum';
import { requireAdmin } from '@/lib/server/auth';
import { updateAppSettings } from '@/lib/server/settings';
import { createApiErrorResponse } from '@/utils/api-error';

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin();

    const body = appSettingsSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await updateAppSettings(body.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to save the settings');
  }
}
