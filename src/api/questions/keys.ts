import type { IQuestionListParams } from './type';

/** BFF paths (see `src/app/api/questions` and `src/app/api/admin`). */
export const QUESTION_KEYS = {
  LIST: '/questions',
  DETAIL: '/questions/:id',
  SUB_CATEGORIES: '/questions/sub-categories',
  ADMIN_LIST: '/admin/questions',
  ADMIN_DETAIL: '/admin/questions/:id',
  ADMIN_INGESTION: '/admin/ingestion',
} as const;

export const questionQueryKeys = {
  all: ['questions'] as const,
  list: (params: IQuestionListParams) => [...questionQueryKeys.all, 'list', params] as const,
  adminList: (params: IQuestionListParams) => [...questionQueryKeys.all, 'admin-list', params] as const,
  detail: (id: string) => [...questionQueryKeys.all, 'detail', id] as const,
  subCategories: (category?: string) => [...questionQueryKeys.all, 'sub-categories', category ?? 'all'] as const,
};
