import { z } from 'zod';

import { DIFFICULTIES, QUESTION_CATEGORIES } from '@/api/questions/type';
import { ROUTES } from '@/constants/routes';

export const PUBLIC_PAGE_SIZE = 20;

const single = (value: unknown) => (Array.isArray(value) ? value[0] : value) || undefined;

/** Search params of the public question list. Anything invalid falls back to "no filter" instead of an error page. */
export const publicQuestionQuerySchema = z.object({
  category: z.preprocess(single, z.enum(QUESTION_CATEGORIES).optional()).catch(undefined),
  difficulty: z.preprocess(single, z.enum(DIFFICULTIES).optional()).catch(undefined),
  q: z.preprocess(single, z.string().trim().max(100).optional()).catch(undefined),
  page: z.preprocess(single, z.coerce.number().int().min(1).max(10_000).default(1)).catch(1),
});

export type PublicQuestionQuery = z.output<typeof publicQuestionQuerySchema>;

/** One URL per filter combination, params always in the same order and page 1 left out: the canonical form. */
export const questionListPath = ({ category, difficulty, q, page }: Partial<PublicQuestionQuery>): string => {
  const params = new URLSearchParams();

  if (category) params.set('category', category);
  if (difficulty) params.set('difficulty', difficulty);
  if (q) params.set('q', q);
  if (page && page > 1) params.set('page', String(page));

  const query = params.toString();

  return query ? `${ROUTES.QUESTIONS}?${query}` : ROUTES.QUESTIONS;
};
