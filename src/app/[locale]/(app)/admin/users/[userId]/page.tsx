import type { Metadata } from 'next';

import { ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { redirect } from '@/i18n/navigation';
import { getCurrentProfile } from '@/lib/server/auth';
import AdminUserDetailPage from '@/modules/admin-users/detail';
import type { PageProps } from '@/types/type';

export async function generateMetadata({ params }: Pick<PageProps<{ locale: string }>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('common.seo', locale);

  return { title: t('adminUsers'), robots: { index: false, follow: false } };
}

export default async function Page({ params }: PageProps<{ locale: string; userId: string }>) {
  const { locale, userId } = await params;
  const profile = await getCurrentProfile();

  // The proxy checks the role claim of the session; this checks the database, the source of truth.
  if (profile?.role !== 'ADMIN') return redirect({ href: ROUTES.HOME, locale });

  return <AdminUserDetailPage userId={userId} currentUserId={profile.id} />;
}
