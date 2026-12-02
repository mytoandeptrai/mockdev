import type { Metadata } from 'next';

import { useTranslationsServer } from '@/hooks/use-translations-server';
import PricingPage from '@/modules/pricing';
import type { PageProps } from '@/types/type';

export async function generateMetadata({ params }: Pick<PageProps<{ locale: string }>, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await useTranslationsServer('common.seo', locale);

  return { title: t('pricing'), robots: { index: false, follow: false } };
}

export default function Page() {
  return <PricingPage />;
}
