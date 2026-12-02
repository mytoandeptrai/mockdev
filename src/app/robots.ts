import type { MetadataRoute } from 'next';

import { env, isProductionEnv } from '@/constants/env';
import { ADMIN_ROUTE_PREFIX, ROUTES } from '@/constants/routes';
import { LOCALES } from '@/i18n/routing';
import { getLocalizedPath } from '@/lib/seo';

/** Pages behind the session guard: crawling them only yields redirects to the login page. */
const PRIVATE_ROUTES = [
  ROUTES.HOME,
  ROUTES.QUESTION_BANK,
  ROUTES.BILLING,
  ROUTES.HISTORY,
  ROUTES.SAVED,
  '/interview',
  ADMIN_ROUTE_PREFIX,
];

export default function robots(): MetadataRoute.Robots {
  const disallow = [
    '/api/',
    ...LOCALES.flatMap((locale) => PRIVATE_ROUTES.map((route) => getLocalizedPath(locale, route))),
  ];

  return {
    rules: isProductionEnv ? { userAgent: '*', allow: '/', disallow } : { userAgent: '*', disallow: '/' },
    sitemap: `${env.APP_URL}/sitemap.xml`,
    host: env.APP_URL,
  };
}
