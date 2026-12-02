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
import { DEFAULT_LOCALE, LOCALES } from '@/i18n/routing';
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

  // Back to the login page in the visitor's language, still heading to the page they wanted.
  const locale = LOCALES.find(
    (code) => code !== DEFAULT_LOCALE && (next === `/${code}` || next?.startsWith(`/${code}/`))
  );
  const destination = locale ? next?.slice(locale.length + 1) : next;
  const params = new URLSearchParams({ [OAUTH_ERROR_PARAM]: reason });

  if (destination && destination !== ROUTES.HOME) params.set(NEXT_PARAM, destination);

  return land(`${locale ? `/${locale}` : ''}${ROUTES.LOGIN}?${params}`);
}
