/** BFF paths (see `src/app/api/resume`). */
export const RESUME_KEYS = {
  LATEST: '/resume',
  PARSE: '/resume/parse',
} as const;

export const resumeQueryKeys = {
  all: ['resume'] as const,
  latest: () => [...resumeQueryKeys.all, 'latest'] as const,
};

export const PARSE_RESUME_MUTATION_KEY = ['resume', 'parse'] as const;
