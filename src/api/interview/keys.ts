import type { IInterviewListParams } from './type';

/** BFF paths (see `src/app/api/interviews`). */
export const INTERVIEW_KEYS = {
  LIST: '/interviews',
  STATS: '/interviews/stats',
  DETAIL: '/interviews/:id',
  MESSAGES: '/interviews/:id/messages',
  HINT: '/interviews/:id/hint',
  FINISH: '/interviews/:id/finish',
  TRANSCRIBE: '/interviews/:id/transcribe',
  JOB_MATCH: '/job-descriptions/match',
  ADMIN_LIST: '/admin/interviews',
  ADMIN_DETAIL: '/admin/interviews/:id',
} as const;

export const interviewQueryKeys = {
  all: ['interviews'] as const,
  /** Prefix of every page of the history, the totals and the admin lists: invalidate it to refresh them all. */
  list: () => [...interviewQueryKeys.all, 'list'] as const,
  page: (params: IInterviewListParams) => [...interviewQueryKeys.list(), 'page', params] as const,
  adminPage: (params: IInterviewListParams) => [...interviewQueryKeys.list(), 'admin-page', params] as const,
  adminDetail: (id: string) => [...interviewQueryKeys.all, 'admin-detail', id] as const,
  /** Nested under `list` so anything that refreshes the history refreshes the totals too. */
  stats: () => [...interviewQueryKeys.list(), 'stats'] as const,
  detail: (id: string) => [...interviewQueryKeys.all, 'detail', id] as const,
};
