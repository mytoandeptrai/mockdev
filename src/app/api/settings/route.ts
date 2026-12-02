import { requireProfile } from '@/lib/server/auth';
import { getAppSettings } from '@/lib/server/settings';
import { createApiErrorResponse } from '@/utils/api-error';

/** The settings the app needs to render for a signed-in user. */
export async function GET() {
  try {
    await requireProfile();

    return Response.json(await getAppSettings());
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the settings');
  }
}
