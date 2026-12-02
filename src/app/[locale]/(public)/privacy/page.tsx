import { setRequestLocale } from 'next-intl/server';

import LegalPageView from '@/modules/legal';
import { legalMetadata } from '@/modules/legal/metadata';
import type { PageProps } from '@/types/type';

export const generateMetadata = legalMetadata('privacy');

export default async function Page({ params }: Pick<PageProps<{ locale: string }>, 'params'>) {
  setRequestLocale((await params).locale);

  return <LegalPageView page='privacy' />;
}
