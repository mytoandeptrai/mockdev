import type { ISavedListParams } from './type';

/** BFF paths (relative to `/api`). */
export const SAVED_KEYS = {
  LIST: '/saved-questions',
  REFS: '/saved-questions/refs',
  DETAIL: '/saved-questions/:id',
  OUTLINE: '/saved-questions/:id/outline',
} as const;

export const savedQueryKeys = {
  all: ['saved-questions'] as const,
  list: (params: ISavedListParams) => [...savedQueryKeys.all, 'list', params] as const,
  refs: () => [...savedQueryKeys.all, 'refs'] as const,
  detail: (id: string) => [...savedQueryKeys.all, 'detail', id] as const,
};
