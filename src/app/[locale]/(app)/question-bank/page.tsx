import type { Metadata } from 'next';

import { useTranslationsServer } from '@/hooks/use-translations-server';
import QuestionsPage from '@/modules/questions';
import type { PageProps } from '@/types/type';

export async function generateMetadata({ params }: Pick<PageProps<{ locale: string }>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('common.seo', locale);

  // The indexable question pages live under `/questions`; this is the signed-in tool.
  return { title: t('questions'), robots: { index: false, follow: false } };
}

export default function Page() {
  return <QuestionsPage />;
}
