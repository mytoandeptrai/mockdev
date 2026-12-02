import type { Metadata } from 'next';

import { ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { redirect } from '@/i18n/navigation';
import { getCurrentProfile } from '@/lib/server/auth';
import AdminInterviewDetailPage from '@/modules/admin-interviews/detail';
import type { PageProps } from '@/types/type';

type Params = { locale: string; sessionId: string };

export async function generateMetadata({ params }: Pick<PageProps<Params>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('common.seo', locale);

  return { title: t('adminInterviews'), robots: { index: false, follow: false } };
}

export default async function Page({ params }: PageProps<Params>) {
  const { locale, sessionId } = await params;
  const profile = await getCurrentProfile();

  // The proxy checks the role claim of the session; this checks the database, the source of truth.
  if (profile?.role !== 'ADMIN') return redirect({ href: ROUTES.HOME, locale });

  return <AdminInterviewDetailPage sessionId={sessionId} />;
}
