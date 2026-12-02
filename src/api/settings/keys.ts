/** BFF paths (relative to `/api`). */
export const SETTINGS_KEYS = {
  DETAIL: '/settings',
  ADMIN: '/admin/settings',
} as const;

export const settingsQueryKeys = {
  all: ['settings'] as const,
};
