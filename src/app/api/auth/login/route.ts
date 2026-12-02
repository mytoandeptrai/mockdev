import type { NextRequest } from 'next/server';

import { createLoginSchema } from '@/api/auth/schema';
import { AUTH_ERROR_CODES, type ILoginResponse } from '@/api/auth/type';
import { HttpStatus } from '@/enums/enum';
import { ACCOUNT_BLOCKED, getCurrentProfile } from '@/lib/server/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createApiErrorResponse } from '@/utils/api-error';

const loginSchema = createLoginSchema({ invalidEmail: 'Invalid email', passwordRequired: 'Password is required' });

/** Browser -> /api/auth/login -> Supabase Auth. The session never reaches the browser: it becomes httpOnly cookies. */
export async function POST(req: NextRequest) {
  const parsed = loginSchema.safeParse(await req.json().catch(() => null));

  if (!parsed.success) {
    return Response.json({ message: parsed.error.issues[0]?.message }, { status: HttpStatus.BAD_REQUEST });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error) {
      const unconfirmed = error.code === AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED;

      return Response.json(
        { message: error.message, code: error.code },
        { status: unconfirmed ? HttpStatus.FORBIDDEN : HttpStatus.UNAUTHORIZED }
      );
    }

    // A blocked account has valid credentials but must not get a session.
    const profile = await getCurrentProfile();

    if (profile?.blockedAt) {
      await supabase.auth.signOut({ scope: 'local' });

      return Response.json({ message: 'Account blocked', code: ACCOUNT_BLOCKED }, { status: HttpStatus.FORBIDDEN });
    }

    return Response.json({ authenticated: true } satisfies ILoginResponse);
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to sign in');
  }
}
