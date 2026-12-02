import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { permanentRedirect } from '@/i18n/navigation';
import { toLocale } from '@/i18n/routing';
import { buildMetadata, toPlainText } from '@/lib/seo';
import { getPublicQuestion } from '@/lib/server/questions';
import PublicQuestionPage from '@/modules/marketing/question';
import type { PageProps } from '@/types/type';
import { questionSlug } from '@/utils/question-slug';

type Props = Pick<PageProps<{ locale: string; slug: string }>, 'params'>;

/** Rendered on first visit, then served from the cache and refreshed at most once an hour. */
export const revalidate = 3600;

export const generateStaticParams = () => [];

// `generateMetadata` and the page share one database read per request.
const getQuestion = cache(getPublicQuestion);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const question = await getQuestion(slug);

  if (!question) return {};

  const { t } = await useTranslationsServer('marketing.seo', locale);
  const { t: tQuestions } = await useTranslationsServer('questions', locale);

  return buildMetadata({
    locale: toLocale(locale),
    path: buildRoute(ROUTES.QUESTION, { slug: questionSlug(question) }),
    title: t('questionTitle', { title: question.title, category: tQuestions(`category.${question.category}`) }),
    description: toPlainText(question.sampleAnswer ?? question.contentMarkdown),
    keywords: question.tags,
    type: 'article',
    modifiedTime: question.updatedAt,
  });
}

export default async function Page({ params }: Props) {
  const { locale, slug } = await params;

  setRequestLocale(locale);

  const question = await getQuestion(slug);

  if (!question) notFound();

  // A renamed question keeps its id: old links move to the current URL.
  const canonical = questionSlug(question);

  if (slug !== canonical) permanentRedirect({ href: buildRoute(ROUTES.QUESTION, { slug: canonical }), locale });

  return <PublicQuestionPage question={question} />;
}
