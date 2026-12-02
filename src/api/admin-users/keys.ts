import type { IAdminUserListParams } from './type';

/** BFF paths (relative to `/api`). */
export const ADMIN_USER_KEYS = {
  LIST: '/admin/users',
  DETAIL: '/admin/users/:id',
  PLAN: '/admin/users/:id/plan',
} as const;

export const adminUserQueryKeys = {
  all: ['admin-users'] as const,
  page: (params: IAdminUserListParams) => [...adminUserQueryKeys.all, 'page', params] as const,
  detail: (id: string) => [...adminUserQueryKeys.all, 'detail', id] as const,
};
