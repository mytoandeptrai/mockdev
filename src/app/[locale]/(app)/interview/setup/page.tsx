import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { toLocale } from '@/i18n/routing';
import { buildMetadata } from '@/lib/seo';
import InterviewSetupPage from '@/modules/interview-setup';
import type { PageProps } from '@/types/type';

export async function generateMetadata({ params }: Pick<PageProps<{ locale: string }>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('common.seo', locale);

  return buildMetadata({
    locale: toLocale(locale),
    path: ROUTES.INTERVIEW_SETUP,
    title: t('interviewSetup'),
    description: t('description'),
  });
}

export default function Page() {
  return (
    <Suspense>
      <InterviewSetupPage />
    </Suspense>
  );
}
