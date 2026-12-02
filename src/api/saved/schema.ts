import { z } from 'zod';

export const SAVED_STATUSES = ['REVIEW', 'MASTERED'] as const;
export const SAVED_NOTE_MAX = 4000;

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

/** Query of `GET /api/saved-questions`. */
export const savedListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  status: z.preprocess(emptyToUndefined, z.enum(SAVED_STATUSES).optional()),
});

/** Body of `POST /api/saved-questions`: exactly one source, a bank question or an interviewer message. */
export const saveQuestionSchema = z
  .object({ questionId: z.uuid().optional(), messageId: z.uuid().optional() })
  .refine(({ questionId, messageId }) => Boolean(questionId) !== Boolean(messageId), {
    message: 'Provide either questionId or messageId',
  });

/** Body of `PATCH /api/saved-questions/:id`. */
export const updateSavedQuestionSchema = z
  .object({ note: z.string().trim().max(SAVED_NOTE_MAX).optional(), status: z.enum(SAVED_STATUSES).optional() })
  .refine(({ note, status }) => note !== undefined || status !== undefined, { message: 'Nothing to update' });

/** Body of `POST /api/saved-questions/:id/outline`. */
export const savedOutlineRequestSchema = z.object({ locale: z.string().max(5).default('en') });

/** What a strong answer covers: points only, never the answer itself. */
export const savedOutlineSchema = z.object({ points: z.array(z.string().trim().min(1).max(300)).min(3).max(6) });
