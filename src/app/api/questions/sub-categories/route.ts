import type { NextRequest } from 'next/server';

import { QUESTION_CATEGORIES, type QuestionCategory } from '@/api/questions/type';
import { QuestionStatus } from '@/generated/prisma/enums';
import { requireProfile } from '@/lib/server/auth';
import { prisma } from '@/lib/server/prisma';
import { createApiErrorResponse } from '@/utils/api-error';

/** Distinct sub-categories of the approved questions, optionally within one category (feeds the filter bar). */
export async function GET(req: NextRequest) {
  try {
    await requireProfile();

    const category = req.nextUrl.searchParams.get('category') as QuestionCategory | null;
    const rows = await prisma.question.findMany({
      where: {
        status: QuestionStatus.APPROVED,
        subCategory: { not: null },
        ...(category && QUESTION_CATEGORIES.includes(category) ? { category } : {}),
      },
      distinct: ['subCategory'],
      select: { subCategory: true },
      orderBy: { subCategory: 'asc' },
    });

    return Response.json(rows.map((row) => row.subCategory));
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to fetch sub-categories');
  }
}
