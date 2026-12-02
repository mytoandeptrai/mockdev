import { z } from 'zod';

import { assignUserPlanSchema } from '@/api/admin-users/schema';
import { HttpStatus } from '@/enums/enum';
import { assignPlan, resetPlan } from '@/lib/server/admin-users';
import { requireAdmin } from '@/lib/server/auth';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ id: string }> };

const userId = async ({ params }: Context) => {
  const id = z.uuid().safeParse((await params).id);

  if (!id.success) throw { status: HttpStatus.NOT_FOUND, message: 'User not found' };

  // Postgres matches a uuid in any casing: compare ids in one form.
  return id.data.toLowerCase();
};

/** Put the user on a plan, starting now, for one month or one year. */
export async function PUT(req: Request, context: Context) {
  try {
    await requireAdmin();

    const body = assignUserPlanSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await assignPlan(await userId(context), body.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to change the plan');
  }
}

/** Back to the default plan. */
export async function DELETE(_req: Request, context: Context) {
  try {
    await requireAdmin();

    return Response.json(await resetPlan(await userId(context)));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to reset the plan');
  }
}
