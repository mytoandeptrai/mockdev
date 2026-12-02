import type { MetadataRoute } from 'next';

import { buildRoute, INDEXABLE_ROUTES, LEGAL_ROUTES, ROUTES } from '@/constants/routes';
import { routing } from '@/i18n/routing';
import { listQuestionSitemapEntries } from '@/lib/server/questions';
import { getAbsoluteUrl, getLanguageAlternates } from '@/lib/seo';
import { questionSlug } from '@/utils/question-slug';

/** Rebuilt at most once an hour, so new questions reach search engines without a deploy. */
export const revalidate = 3600;

const PRIORITY: Record<string, number> = { [ROUTES.LANDING]: 1, [ROUTES.QUESTIONS]: 0.9, [ROUTES.PRICING]: 0.8 };

const FREQUENCY: Record<string, 'daily'> = { [ROUTES.QUESTIONS]: 'daily' };

const entries = (route: string, extra: Partial<MetadataRoute.Sitemap[number]>): MetadataRoute.Sitemap =>
  routing.locales.map((locale) => ({
    url: getAbsoluteUrl(locale, route),
    alternates: { languages: getLanguageAlternates(route) },
    ...extra,
  }));

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Without a database (e.g. an image build) the sitemap still lists the static pages.
  const questions = await listQuestionSitemapEntries().catch(() => []);
  const newest = questions.reduce<Date | undefined>(
    (latest, { updatedAt }) => (!latest || updatedAt > latest ? updatedAt : latest),
    undefined
  );

  return [
    ...INDEXABLE_ROUTES.flatMap((route) =>
      entries(route, {
        lastModified: route === ROUTES.LANDING || route === ROUTES.QUESTIONS ? newest : undefined,
        changeFrequency: FREQUENCY[route] ?? (LEGAL_ROUTES.includes(route) ? 'yearly' : 'weekly'),
        priority: PRIORITY[route] ?? 0.3,
      })
    ),
    ...questions.flatMap((question) =>
      entries(buildRoute(ROUTES.QUESTION, { slug: questionSlug(question) }), {
        lastModified: question.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.6,
      })
    ),
  ];
}
