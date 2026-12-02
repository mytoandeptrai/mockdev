import type { Metadata } from 'next';

import { useTranslationsServer } from '@/hooks/use-translations-server';
import { toLocale } from '@/i18n/routing';
import { buildMetadata } from '@/lib/seo';
import { getQuestionCounts, roundDown } from '@/modules/marketing/data';
import { publicQuestionQuerySchema, questionListPath } from '@/modules/marketing/question-filters';
import PublicQuestionsPage from '@/modules/marketing/questions';
import type { PageProps } from '@/types/type';

export async function generateMetadata({ params, searchParams }: PageProps<{ locale: string }>): Promise<Metadata> {
  const { locale } = await params;
  const query = publicQuestionQuerySchema.parse(await searchParams);
  const { t } = await useTranslationsServer('marketing.seo', locale);
  const { t: tQuestions } = await useTranslationsServer('questions', locale);
  const { byCategory, total } = await getQuestionCounts();
  const category = query.category ? tQuestions(`category.${query.category}`) : null;
  let title = t('questionsTitle');
  let description = t('questionsDescription', { count: roundDown(total) || 1000 });

  if (query.category && category) {
    title = query.difficulty
      ? t('levelTitle', { category, level: tQuestions(`difficulty.${query.difficulty}`) })
      : t('categoryTitle', { category });
    description = t('categoryDescription', { category, count: byCategory[query.category] ?? 0 });
  }

  if (query.page > 1) title = `${title} - ${t('pageSuffix', { page: query.page })}`;

  return buildMetadata({
    locale: toLocale(locale),
    // The canonical URL keeps the filters and the page; search results are not worth indexing.
    path: questionListPath({ ...query, q: undefined }),
    title,
    description,
    keywords: t('keywords').split(', '),
    noIndex: Boolean(query.q),
  });
}

export default async function Page({ searchParams }: PageProps<{ locale: string }>) {
  return <PublicQuestionsPage query={publicQuestionQuerySchema.parse(await searchParams)} />;
}
