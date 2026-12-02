import createMiddleware from 'next-intl/middleware';
import { type NextRequest, NextResponse } from 'next/server';

import { ADMIN_ROUTE_PREFIX, PUBLIC_ROUTES, ROUTES } from '@/constants/routes';
import { getProxyUser } from '@/lib/supabase/proxy';
import { DEFAULT_LOCALE, LOCALES, routing } from './i18n/routing';

// Next.js 16 renamed `middleware.ts` to `proxy.ts`. next-intl negotiates the locale and handles redirects here.
const intlProxy = createMiddleware(routing);

const LOCALE_PREFIX = new RegExp(`^/(${LOCALES.join('|')})(?=/|$)`);
const ADMIN_ROLE = 'ADMIN';

const splitLocale = (pathname: string) => {
  const locale = pathname.match(LOCALE_PREFIX)?.[1] ?? DEFAULT_LOCALE;
  const path = pathname.replace(LOCALE_PREFIX, '') || '/';

  return { locale, path };
};

const withLocale = (locale: string, path: string) => {
  if (locale === DEFAULT_LOCALE) return path;

  return path === '/' ? `/${locale}` : `/${locale}${path}`;
};

/**
 * Session and role guard. The Supabase session lives in httpOnly cookies, so the server decides before rendering:
 * anonymous visitors go to the login page, and `/admin/*` needs the `ADMIN` role (checked again by the pages
 * and Route Handlers against the database).
 */
export default async function proxy(req: NextRequest) {
  const { locale, path } = splitLocale(req.nextUrl.pathname);
  const cookiesToSet: Parameters<typeof getProxyUser>[1] = [];
  const user = await getProxyUser(req, cookiesToSet);
  const isPublic = PUBLIC_ROUTES.includes(path);
  const isAdminRoute = path === ADMIN_ROUTE_PREFIX || path.startsWith(`${ADMIN_ROUTE_PREFIX}/`);
  const redirectTo = (route: string) => NextResponse.redirect(new URL(withLocale(locale, route), req.url));

  let response: NextResponse;

  if (!user && !isPublic) response = redirectTo(ROUTES.LOGIN);
  else if (user && isPublic) response = redirectTo(ROUTES.HOME);
  else if (user && isAdminRoute && user.role !== ADMIN_ROLE) response = redirectTo(ROUTES.HOME);
  else response = intlProxy(req);

  // Keep a session that was refreshed while validating it.
  for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);

  return response;
}

export const config = {
  // Skip API routes, Next internals, metadata files and files with an extension.
  matcher: ['/((?!api|_next|_vercel|opengraph-image|twitter-image|.*\\..*).*)'],
};
