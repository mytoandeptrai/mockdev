import type { Metadata } from 'next';

import { ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { redirect } from '@/i18n/navigation';
import { getCurrentProfile } from '@/lib/server/auth';
import AdminUsersPage from '@/modules/admin-users';
import type { PageProps } from '@/types/type';

export async function generateMetadata({ params }: Pick<PageProps<{ locale: string }>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('common.seo', locale);

  return { title: t('adminUsers'), robots: { index: false, follow: false } };
}

export default async function Page({ params }: PageProps<{ locale: string }>) {
  const { locale } = await params;
  const profile = await getCurrentProfile();

  // The proxy checks the role claim of the session; this checks the database, the source of truth.
  if (profile?.role !== 'ADMIN') return redirect({ href: ROUTES.HOME, locale });

  return <AdminUsersPage currentUserId={profile.id} />;
}
