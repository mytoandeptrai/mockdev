import type { NextRequest } from 'next/server';

import { createRegisterBodySchema } from '@/api/auth/schema';
import { AUTH_ERROR_CODES, type IRegisterResponse } from '@/api/auth/type';
import { env } from '@/constants/env';
import { HttpStatus } from '@/enums/enum';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createApiErrorResponse } from '@/utils/api-error';

const registerSchema = createRegisterBodySchema({
  invalidEmail: 'Invalid email',
  nameRequired: 'Name is required',
  passwordTooShort: 'Password is too short',
});

/**
 * Create the Supabase Auth user. The `profiles` row is written by the `on_auth_user_created` database trigger
 * (and lazily by `getCurrentProfile` should the trigger be missing).
 */
export async function POST(req: NextRequest) {
  const parsed = registerSchema.safeParse(await req.json().catch(() => null));

  if (!parsed.success) {
    return Response.json({ message: parsed.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
  }

  try {
    const { email, password, fullName } = parsed.data;
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName }, emailRedirectTo: `${env.APP_URL}/api/auth/callback` },
    });

    if (error) {
      const taken = error.code === 'user_already_exists' || error.code === 'email_exists';

      return Response.json(
        { message: error.message, code: taken ? AUTH_ERROR_CODES.EMAIL_TAKEN : error.code },
        { status: taken ? HttpStatus.CONFLICT : (error.status ?? HttpStatus.BAD_REQUEST) }
      );
    }

    // With email confirmation on, Supabase hides existing accounts behind a user without identities.
    if (data.user && data.user.identities?.length === 0) {
      return Response.json(
        { message: 'Email already registered', code: AUTH_ERROR_CODES.EMAIL_TAKEN },
        { status: HttpStatus.CONFLICT }
      );
    }

    return Response.json({ needsEmailConfirmation: !data.session } satisfies IRegisterResponse, {
      status: HttpStatus.CREATED,
    });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to create the account');
  }
}
