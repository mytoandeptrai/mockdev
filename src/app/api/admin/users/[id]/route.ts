import { z } from 'zod';

import { updateAdminUserSchema } from '@/api/admin-users/schema';
import { HttpStatus } from '@/enums/enum';
import { deleteUser, getUserDetail, updateUser } from '@/lib/server/admin-users';
import { requireAdmin } from '@/lib/server/auth';
import { createApiErrorResponse } from '@/utils/api-error';

type Context = { params: Promise<{ id: string }> };

const userId = async ({ params }: Context) => {
  const id = z.uuid().safeParse((await params).id);

  if (!id.success) throw { status: HttpStatus.NOT_FOUND, message: 'User not found' };

  // Postgres matches a uuid in any casing: compare ids in one form.
  return id.data.toLowerCase();
};

/** One account with its plan, usage, interviews and payments. */
export async function GET(_req: Request, context: Context) {
  try {
    await requireAdmin();

    return Response.json(await getUserDetail(await userId(context)));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch the user');
  }
}

/** Change the role, block or unblock. */
export async function PATCH(req: Request, context: Context) {
  try {
    const admin = await requireAdmin();
    const body = updateAdminUserSchema.safeParse(await req.json().catch(() => null));

    if (!body.success) {
      return Response.json({ message: body.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
    }

    return Response.json(await updateUser(admin, await userId(context), body.data));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to update the user');
  }
}

/** Delete the account and everything it owns. */
export async function DELETE(_req: Request, context: Context) {
  try {
    const admin = await requireAdmin();

    await deleteUser(admin, await userId(context));

    return new Response(null, { status: HttpStatus.NO_CONTENT });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to delete the user');
  }
}
