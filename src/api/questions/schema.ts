import { z } from 'zod';

import { DIFFICULTIES, QUESTION_CATEGORIES, QUESTION_STATUSES } from './type';

const emptyToUndefined = (value: unknown) =>
  value === null || (typeof value === 'string' && value.trim() === '') ? undefined : value;

/** Query string of the list endpoints. */
export const questionListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  category: z.preprocess(emptyToUndefined, z.enum(QUESTION_CATEGORIES).optional()),
  subCategory: z.preprocess(emptyToUndefined, z.string().max(80).optional()),
  difficulty: z.preprocess(emptyToUndefined, z.enum(DIFFICULTIES).optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
  status: z.preprocess(emptyToUndefined, z.enum(QUESTION_STATUSES).optional()),
});

export interface IQuestionSchemaMessages {
  required: string;
}

/** Admin create/edit form. Lists are edited as text (one trap per line, comma-separated tags). */
export const createQuestionFormSchema = (messages: IQuestionSchemaMessages) =>
  z.object({
    title: z.string().trim().min(8, messages.required).max(300),
    category: z.enum(QUESTION_CATEGORIES, messages.required),
    subCategory: z.string().trim().max(80),
    difficulty: z.enum(DIFFICULTIES, messages.required),
    contentMarkdown: z.string().trim().min(1, messages.required),
    sampleAnswer: z.string().trim(),
    trapPoints: z.string(),
    tags: z.string(),
    sourceUrl: z.union([z.literal(''), z.url()]),
    status: z.enum(QUESTION_STATUSES),
  });

export type QuestionFormData = z.input<ReturnType<typeof createQuestionFormSchema>>;

const questionFields = {
  title: z.string().trim().min(8).max(300),
  category: z.enum(QUESTION_CATEGORIES),
  subCategory: z.string().trim().max(80).nullish(),
  difficulty: z.enum(DIFFICULTIES),
  contentMarkdown: z.string().trim().min(1),
  sampleAnswer: z.string().trim().nullish(),
  trapPoints: z.array(z.string().trim().min(1)).max(12),
  tags: z.array(z.string().trim().min(1)).max(12),
  sourceUrl: z.url().nullish(),
  status: z.enum(QUESTION_STATUSES),
};

/** Body of `POST /api/admin/questions`. */
export const questionBodySchema = z.object({
  ...questionFields,
  trapPoints: questionFields.trapPoints.default([]),
  tags: questionFields.tags.default([]),
  status: questionFields.status.default('APPROVED'),
});

/** Body of `PATCH /api/admin/questions/:id`: any subset, e.g. `{ status }` for the approve/archive toggle. */
export const questionPatchSchema = z.object(questionFields).partial();

export type IQuestionBody = z.input<typeof questionBodySchema>;
export type IQuestionPatch = z.input<typeof questionPatchSchema>;

const splitList = (value: string, separator: RegExp) =>
  value
    .split(separator)
    .map((entry) => entry.trim())
    .filter(Boolean);

export const questionFormToBody = (form: QuestionFormData): IQuestionBody => ({
  ...form,
  subCategory: form.subCategory || null,
  sampleAnswer: form.sampleAnswer || null,
  sourceUrl: form.sourceUrl || null,
  trapPoints: splitList(form.trapPoints, /\n/),
  tags: splitList(form.tags, /,/),
});
