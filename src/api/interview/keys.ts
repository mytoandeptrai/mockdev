/** BFF paths (see `src/app/api/interviews`). */
export const INTERVIEW_KEYS = {
  LIST: '/interviews',
  STATS: '/interviews/stats',
  DETAIL: '/interviews/:id',
  MESSAGES: '/interviews/:id/messages',
  HINT: '/interviews/:id/hint',
  FINISH: '/interviews/:id/finish',
} as const;

export const interviewQueryKeys = {
  all: ['interviews'] as const,
  list: () => [...interviewQueryKeys.all, 'list'] as const,
  /** Nested under `list` so anything that refreshes the history refreshes the totals too. */
  stats: () => [...interviewQueryKeys.list(), 'stats'] as const,
  detail: (id: string) => [...interviewQueryKeys.all, 'detail', id] as const,
};
