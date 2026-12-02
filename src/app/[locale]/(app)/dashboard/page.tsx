import type { Metadata } from 'next';

import { useTranslationsServer } from '@/hooks/use-translations-server';
import { getCurrentProfile } from '@/lib/server/auth';
import HomePage from '@/modules/home';
import type { PageProps } from '@/types/type';

export async function generateMetadata({ params }: Pick<PageProps<{ locale: string }>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('common.seo', locale);

  return { title: t('home'), robots: { index: false, follow: false } };
}

export default async function Page() {
  const profile = await getCurrentProfile();

  return <HomePage name={profile?.fullName || profile?.email.split('@')[0] || ''} />;
}
