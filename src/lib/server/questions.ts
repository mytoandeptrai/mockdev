import 'server-only';

import type { z } from 'zod';

import type { questionListQuerySchema } from '@/api/questions/schema';
import type { IQuestion, IQuestionListResponse } from '@/api/questions/type';
import type { Prisma, Question } from '@/generated/prisma/client';
import { QuestionStatus } from '@/generated/prisma/enums';
import { escapeLike } from '@/lib/server/like';
import { prisma } from '@/lib/server/prisma';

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
