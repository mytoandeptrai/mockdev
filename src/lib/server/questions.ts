import 'server-only';

import type { z } from 'zod';

import type { questionListQuerySchema } from '@/api/questions/schema';
import type { IQuestion, IQuestionListResponse } from '@/api/questions/type';
import type { Prisma, Question } from '@/generated/prisma/client';
import { QuestionStatus } from '@/generated/prisma/enums';
import { escapeLike } from '@/lib/server/like';
import { prisma } from '@/lib/server/prisma';
import { parseQuestionSlug } from '@/utils/question-slug';

export const serializeQuestion = (question: Question): IQuestion => {
  const { contentHash: _contentHash, createdAt, updatedAt, ...rest } = question;

  return { ...rest, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() };
};

type ListQuery = z.output<typeof questionListQuerySchema>;

/** Paginated question list. Learners (`adminView: false`) only ever see approved questions. */
export const listQuestions = async (
  { page, pageSize, category, subCategory, difficulty, search, status }: ListQuery,
  { adminView = false }: { adminView?: boolean } = {}
): Promise<IQuestionListResponse> => {
  const where: Prisma.QuestionWhereInput = {
    status: adminView ? status : QuestionStatus.APPROVED,
    category,
    subCategory,
    difficulty,
    ...(search
      ? {
          OR: [
            { title: { contains: escapeLike(search), mode: 'insensitive' } },
            { subCategory: { contains: escapeLike(search), mode: 'insensitive' } },
            { tags: { has: search.toLowerCase() } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.question.count({ where }),
    prisma.question.findMany({
      where,
      omit: { contentMarkdown: true, sampleAnswer: true, contentHash: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map(({ createdAt, updatedAt, ...rest }) => ({
      ...rest,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    })),
    meta: {
      total,
      count: rows.length,
      per_page: pageSize,
      current_page: page,
      total_pages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
};

/* -------------------------------------------------------------------------- */
/*                         Public (indexable) question pages                   */
/* -------------------------------------------------------------------------- */

/** An approved question by the id prefix of its public slug (see `questionSlug`). */
export const getPublicQuestion = async (slug: string): Promise<IQuestion | null> => {
  const prefix = parseQuestionSlug(slug);

  if (!prefix) return null;

  const [match] = await prisma.$queryRaw<{ id: string }[]>`
    select id from questions where id::text like ${`${prefix}%`} and status = 'APPROVED' order by "createdAt" limit 1
  `;
  const question = match ? await prisma.question.findUnique({ where: { id: match.id } }) : null;

  return question ? serializeQuestion(question) : null;
};

/** Other approved questions of the same category, same topic first: the internal links of a question page. */
export const listRelatedQuestions = async (
  { id, category, subCategory }: Pick<IQuestion, 'id' | 'category' | 'subCategory'>,
  take = 6
) => {
  const select = { id: true, title: true, difficulty: true } as const;
  const base = { status: QuestionStatus.APPROVED, category, id: { not: id } };
  const sameTopic = subCategory
    ? await prisma.question.findMany({ where: { ...base, subCategory }, select, orderBy: { createdAt: 'desc' }, take })
    : [];

  if (sameTopic.length >= take) return sameTopic;

  const rest = await prisma.question.findMany({
    where: { ...base, id: { notIn: [id, ...sameTopic.map((item) => item.id)] } },
    select,
    orderBy: { createdAt: 'desc' },
    take: take - sameTopic.length,
  });

  return [...sameTopic, ...rest];
};

/** Every approved question, for `sitemap.xml`. */
// `async`: without a database the client throws on access, which must be a rejection the sitemap can catch.
export const listQuestionSitemapEntries = async () =>
  prisma.question.findMany({
    where: { status: QuestionStatus.APPROVED },
    select: { id: true, title: true, updatedAt: true },
    orderBy: { createdAt: 'desc' },
  });

/** Approved questions per category, for the landing page and the category filter. */
export const countQuestionsByCategory = async () => {
  const rows = await prisma.question.groupBy({
    by: ['category'],
    where: { status: QuestionStatus.APPROVED },
    _count: { _all: true },
  });

  return Object.fromEntries(rows.map((row) => [row.category, row._count._all])) as Partial<
    Record<IQuestion['category'], number>
  >;
};
