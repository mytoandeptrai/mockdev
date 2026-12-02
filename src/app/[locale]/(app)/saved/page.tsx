import type { Metadata } from 'next';

import { useTranslationsServer } from '@/hooks/use-translations-server';
import SavedQuestionsPage from '@/modules/saved-questions';
import type { PageProps } from '@/types/type';

export async function generateMetadata({ params }: Pick<PageProps<{ locale: string }>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('common.seo', locale);

  // Private, per-user page: never indexed.
  return { title: t('saved'), robots: { index: false, follow: false } };
}

export default function Page() {
  return <SavedQuestionsPage />;
}
