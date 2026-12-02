import type { Metadata } from 'next';

import { toLocale } from '@/i18n/routing';
import { buildMetadata } from '@/lib/seo';
import type { PageProps } from '@/types/type';
import { getLegalDocument } from './content';
import { LEGAL_PAGE_ROUTES, type LegalPage } from './types';

/** `generateMetadata` of a policy page. */
export const legalMetadata =
  (page: LegalPage) =>
  async ({ params }: Pick<PageProps<{ locale: string }>, 'params'>): Promise<Metadata> => {
    const locale = toLocale((await params).locale);
    const { title, description } = getLegalDocument(locale, page);

    return buildMetadata({ locale, path: LEGAL_PAGE_ROUTES[page], title, description });
  };
