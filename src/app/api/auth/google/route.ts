import { type NextRequest, NextResponse } from 'next/server';

import { env } from '@/constants/env';
import {
  NEXT_PARAM,
  OAUTH_ERROR,
  OAUTH_ERROR_PARAM,
  OAUTH_NEXT_COOKIE,
  ROUTES,
  safeNextPath,
} from '@/constants/routes';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const NEXT_MAX_AGE = 600;

/** Start Google sign-in: remember where to land, then hand over to Google through Supabase. */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${env.APP_URL}/api/auth/callback`, skipBrowserRedirect: true },
    });

    if (!error && data.url) {
      const response = NextResponse.redirect(data.url);
      const next = safeNextPath(req.nextUrl.searchParams.get(NEXT_PARAM));

      if (next) {
        response.cookies.set(OAUTH_NEXT_COOKIE, next, {
          httpOnly: true,
          sameSite: 'lax',
          secure: env.APP_URL.startsWith('https'),
          path: '/',
          maxAge: NEXT_MAX_AGE,
        });
      }

      return response;
    }
  } catch {
    // Fall through to the login page.
  }

  return NextResponse.redirect(`${env.APP_URL}${ROUTES.LOGIN}?${OAUTH_ERROR_PARAM}=${OAUTH_ERROR.FAILED}`);
}
