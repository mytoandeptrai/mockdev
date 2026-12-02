export const ROUTES = {
  /** Public landing page. */
  LANDING: '/',
  /** Dashboard of a signed-in user. */
  HOME: '/dashboard',
  LOGIN: '/login',
  REGISTER: '/register',
  /** Public, indexable question pages. */
  QUESTIONS: '/questions',
  QUESTION: '/questions/:slug',
  /** Public plan comparison. */
  PRICING: '/pricing',
  /** Question bank inside the app (filters, save, practice). */
  PRIVACY: '/privacy',
  TERMS: '/terms',
  REFUND_POLICY: '/refund-policy',
  CONTENT_SOURCES: '/content-sources',
  ABOUT: '/about',
  QUESTION_BANK: '/question-bank',
  INTERVIEW_SETUP: '/interview/setup',
  INTERVIEW_SESSION: '/interview/:sessionId',
  HISTORY: '/history',
  SAVED: '/saved',
  /** Plan, usage and checkout of a signed-in user. */
  BILLING: '/billing',
  ADMIN_QUESTIONS: '/admin/questions',
  ADMIN_INTERVIEWS: '/admin/interviews',
  ADMIN_INTERVIEW: '/admin/interviews/:sessionId',
  ADMIN_PLANS: '/admin/plans',
  ADMIN_ORDERS: '/admin/orders',
  ADMIN_USERS: '/admin/users',
  ADMIN_SETTINGS: '/admin/settings',
  ADMIN_AI_USAGE: '/admin/ai-usage',
  ADMIN_USER: '/admin/users/:userId',
} as const;

/** Sign-in pages: reachable without a session, and signed-in users are sent to their dashboard instead. */
export const PUBLIC_ROUTES: string[] = [ROUTES.LOGIN, ROUTES.REGISTER];

/**
 * Marketing pages anyone may read, mapped to where a signed-in user lands instead (the in-app counterpart).
 * Pages below `/questions/` are public too and are shown to everyone as they are.
 */
export const MARKETING_ROUTES: Record<string, string> = {
  [ROUTES.LANDING]: ROUTES.HOME,
  [ROUTES.PRICING]: ROUTES.BILLING,
  [ROUTES.QUESTIONS]: ROUTES.QUESTION_BANK,
};

/** Policy and contact pages: public, and shown to signed-in users as they are. */
export const LEGAL_ROUTES: string[] = [
  ROUTES.PRIVACY,
  ROUTES.TERMS,
  ROUTES.REFUND_POLICY,
  ROUTES.CONTENT_SOURCES,
  ROUTES.ABOUT,
];

/** Routes only the `ADMIN` role may open. */
export const ADMIN_ROUTE_PREFIX = '/admin';

/** Static routes listed in `sitemap.xml` (question pages are added from the database). */
export const INDEXABLE_ROUTES: string[] = [ROUTES.LANDING, ROUTES.QUESTIONS, ROUTES.PRICING, ...LEGAL_ROUTES];

/**
 * Replace `:param` placeholders of a route.
 * @example buildRoute('/users/:id', { id: 1 }) // '/users/1'
 */
export const buildRoute = (route: string, params: Record<string, string | number> = {}): string =>
  Object.entries(params).reduce(
    (path, [key, value]) => path.replace(`:${key}`, encodeURIComponent(String(value))),
    route
  );

/** Query param of the login page: the in-app path to open after signing in. */
export const NEXT_PARAM = 'next';

const SAME_SITE = 'http://same.site';

/**
 * Only same-site paths are followed. The path is resolved the way a browser would (which drops tabs and
 * newlines and treats `\\` as `/`), so `/\t/evil.example` or `/\\evil.example` cannot leave the site.
 */
export const safeNextPath = (next: string | null): string | null => {
  if (!next?.startsWith('/')) return null;

  try {
    const url = new URL(next, SAME_SITE);

    // `/.//evil.example` resolves to the path `//evil.example`, which read again is another site.
    if (url.origin !== SAME_SITE || url.pathname.startsWith('//')) return null;

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
};

/** Where Google sign-in lands once it is done (kept in a cookie while the visitor is at Google). */
export const OAUTH_NEXT_COOKIE = 'oauth_next';

/** Why the login page was reopened after a sign-in that happened outside the form. */
export const OAUTH_ERROR_PARAM = 'error';
export const OAUTH_ERROR = { FAILED: 'google', BLOCKED: 'blocked' } as const;
