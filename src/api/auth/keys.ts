/** BFF paths (see `src/app/api/auth`). */
export const AUTH_KEYS = {
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  LOGOUT: '/auth/logout',
  SESSION: '/auth/session',
} as const;

export const authQueryKeys = {
  all: ['auth'] as const,
  session: () => [...authQueryKeys.all, 'session'] as const,
};
