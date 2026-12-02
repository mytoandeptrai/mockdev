import type { Metadata } from 'next';

import { useTranslationsServer } from '@/hooks/use-translations-server';
import InterviewRoomPage from '@/modules/interview-room';
import type { PageProps } from '@/types/type';

type Params = { locale: string; sessionId: string };

export async function generateMetadata({ params }: Pick<PageProps<Params>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('common.seo', locale);

  // Private, per-user page: never indexed.
  return { title: t('interviewRoom'), robots: { index: false, follow: false } };
}

export default async function Page({ params }: PageProps<Params>) {
  const { sessionId } = await params;

  return <InterviewRoomPage sessionId={sessionId} />;
}
