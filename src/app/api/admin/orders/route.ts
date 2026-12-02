import type { NextRequest } from 'next/server';

import { adminOrderListQuerySchema } from '@/api/billing/schema';
import { HttpStatus } from '@/enums/enum';
import { requireAdmin } from '@/lib/server/auth';
import { listAllOrders } from '@/lib/server/billing/orders';
import { createApiErrorResponse } from '@/utils/api-error';

/** One page of every user's payments, newest first. */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const query = adminOrderListQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));

    if (!query.success) {
      return Response.json({ message: query.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await listAllOrders(query.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the payments');
  }
}
