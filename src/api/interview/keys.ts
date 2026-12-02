/** BFF paths (see `src/app/api/interviews`). */
export const INTERVIEW_KEYS = {
  LIST: '/interviews',
  DETAIL: '/interviews/:id',
  MESSAGES: '/interviews/:id/messages',
  FINISH: '/interviews/:id/finish',
} as const;

export const interviewQueryKeys = {
  all: ['interviews'] as const,
  list: () => [...interviewQueryKeys.all, 'list'] as const,
  detail: (id: string) => [...interviewQueryKeys.all, 'detail', id] as const,
};
