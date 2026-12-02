/** BFF paths (see `src/app/api/auth`). */
export const AUTH_KEYS = {
  LOGOUT: '/auth/logout',
  SESSION: '/auth/session',
} as const;

export const authQueryKeys = {
  all: ['auth'] as const,
  session: () => [...authQueryKeys.all, 'session'] as const,
};
