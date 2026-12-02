import { type NextRequest, NextResponse } from 'next/server';

import { env } from '@/constants/env';
import { OAUTH_ERROR, OAUTH_ERROR_PARAM, OAUTH_NEXT_COOKIE, ROUTES, safeNextPath } from '@/constants/routes';
import { getCurrentProfile } from '@/lib/server/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Landing URL of the confirmation email and of Google sign-in: exchange the one-time code for a session, then open
 * the app (or the page Google sign-in was started for).
 */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const next = safeNextPath(req.cookies.get(OAUTH_NEXT_COOKIE)?.value ?? null);
  const land = (path: string) => {
    const response = NextResponse.redirect(`${env.APP_URL}${path}`);

    response.cookies.delete(OAUTH_NEXT_COOKIE);

    return response;
  };
  let reason: string = OAUTH_ERROR.FAILED;

  if (code) {
    try {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (!error) {
        // A blocked account must not get a session.
        const profile = await getCurrentProfile();

        if (!profile?.blockedAt) return land(next ?? ROUTES.HOME);

        await supabase.auth.signOut({ scope: 'local' });
        reason = OAUTH_ERROR.BLOCKED;
      }
    } catch {
      // Fall through to the login page.
    }
  }

  return land(`${ROUTES.LOGIN}?${OAUTH_ERROR_PARAM}=${reason}`);
}
