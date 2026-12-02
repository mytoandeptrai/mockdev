import type { NextRequest } from 'next/server';

import { adminUserListQuerySchema } from '@/api/admin-users/schema';
import { HttpStatus } from '@/enums/enum';
import { listUsers } from '@/lib/server/admin-users';
import { requireAdmin } from '@/lib/server/auth';
import { createApiErrorResponse } from '@/utils/api-error';

/** One page of every account, newest first. */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const query = adminUserListQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));

    if (!query.success) {
      return Response.json({ message: query.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await listUsers(query.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the users');
  }
}
