import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { toLocale } from '@/i18n/routing';
import { buildMetadata } from '@/lib/seo';
import { getQuestionCounts, roundDown } from '@/modules/marketing/data';
import LandingPage from '@/modules/marketing/landing';
import type { PageProps } from '@/types/type';

/** Prerendered, refreshed at most every 10 minutes (question counts, plan prices). */
export const revalidate = 600;

export async function generateMetadata({ params }: Pick<PageProps<{ locale: string }>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('marketing.seo', locale);
  const { total } = await getQuestionCounts();

  return buildMetadata({
    locale: toLocale(locale),
    path: ROUTES.LANDING,
    title: { absolute: t('landingTitle') },
    description: t('landingDescription', { count: roundDown(total) || 1000 }),
    keywords: t('keywords').split(', '),
  });
}

export default async function Page({ params }: Pick<PageProps<{ locale: string }>, 'params'>) {
  setRequestLocale((await params).locale);

  return <LandingPage />;
}
