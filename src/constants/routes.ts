export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  QUESTIONS: '/questions',
  INTERVIEW_SETUP: '/interview/setup',
  INTERVIEW_SESSION: '/interview/:sessionId',
  HISTORY: '/history',
  SAVED: '/saved',
  PRICING: '/pricing',
  ADMIN_QUESTIONS: '/admin/questions',
  ADMIN_INTERVIEWS: '/admin/interviews',
  ADMIN_INTERVIEW: '/admin/interviews/:sessionId',
  ADMIN_PLANS: '/admin/plans',
  ADMIN_ORDERS: '/admin/orders',
  ADMIN_USERS: '/admin/users',
  ADMIN_USER: '/admin/users/:userId',
} as const;

/** Routes that stay reachable without a session (signed-in users are sent home instead). */
export const PUBLIC_ROUTES: string[] = [ROUTES.LOGIN, ROUTES.REGISTER];

/** Routes only the `ADMIN` role may open. */
export const ADMIN_ROUTE_PREFIX = '/admin';

/** Routes listed in `sitemap.xml`: everything else sits behind the session guard. */
export const INDEXABLE_ROUTES: string[] = [ROUTES.LOGIN, ROUTES.REGISTER];

/**
 * Replace `:param` placeholders of a route.
 * @example buildRoute('/users/:id', { id: 1 }) // '/users/1'
 */
export const buildRoute = (route: string, params: Record<string, string | number> = {}): string =>
  Object.entries(params).reduce(
    (path, [key, value]) => path.replace(`:${key}`, encodeURIComponent(String(value))),
    route
  );
