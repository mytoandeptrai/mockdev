import { Search } from 'lucide-react';

import { DIFFICULTIES, QUESTION_CATEGORIES } from '@/api/questions/type';
import { JsonLd } from '@/components/seo/json-ld';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { Link } from '@/i18n/navigation';
import { breadcrumbJsonLd, getAbsoluteUrl, itemListJsonLd } from '@/lib/seo';
import { listQuestions } from '@/lib/server/questions';
import { cn } from '@/lib/utils';
import { questionSlug } from '@/utils/question-slug';
import { LevelBadge } from './components/level-badge';
import { PUBLIC_PAGE_SIZE, type PublicQuestionQuery, questionListPath } from './question-filters';

const chipClass = (active: boolean) =>
  cn(
    'rounded-full border px-3 py-1 text-sm transition-colors',
    active ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-muted'
  );

/** Pages around the current one, with the first and last always present: `1 … 4 5 6 … 97`. */
const pageWindow = (current: number, total: number): (number | null)[] => {
  const pages = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  return pages.flatMap((page, index) => (index && page - pages[index - 1] > 1 ? [null, page] : [page]));
};

/** Public, crawlable question list: every filter and page is a plain link, so it works without JavaScript. */
export default async function PublicQuestionsPage({ query }: { query: PublicQuestionQuery }) {
  const { t, locale } = await useTranslationsServer('marketing.questions');
  const { t: tSeo } = await useTranslationsServer('marketing.seo');
  const { t: tQuestions } = await useTranslationsServer('questions');
  const { category, difficulty, q, page } = query;
  const { items, meta } = await listQuestions({ page, pageSize: PUBLIC_PAGE_SIZE, category, difficulty, search: q });
  const categoryName = category ? tQuestions(`category.${category}`) : null;
  const levelName = difficulty ? tQuestions(`difficulty.${difficulty}`) : null;
  let heading = t('title');

  if (categoryName) {
    heading = levelName
      ? tSeo('levelTitle', { category: categoryName, level: levelName })
      : tSeo('categoryTitle', { category: categoryName });
  }

  const hasFilters = Boolean(category || difficulty || q);
  const crumbs = [
    { name: t('home'), url: getAbsoluteUrl(locale) },
    { name: t('title'), url: getAbsoluteUrl(locale, ROUTES.QUESTIONS) },
    ...(categoryName ? [{ name: categoryName, url: getAbsoluteUrl(locale, questionListPath({ category })) }] : []),
  ];

  return (
    <div className='space-y-8'>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd
        data={itemListJsonLd(
          items.map((item) => ({
            name: item.title,
            url: getAbsoluteUrl(locale, buildRoute(ROUTES.QUESTION, { slug: questionSlug(item) })),
          }))
        )}
      />
      <header className='space-y-3'>
        <h1 className='text-3xl font-bold tracking-tight text-balance md:text-4xl'>{heading}</h1>
        <p className='text-muted-foreground max-w-3xl'>{t('subtitle')}</p>
      </header>

      <div className='space-y-4'>
        <form role='search' className='flex max-w-xl gap-2'>
          {category ? <input type='hidden' name='category' value={category} /> : null}
          {difficulty ? <input type='hidden' name='difficulty' value={difficulty} /> : null}
          <input
            className='border-input bg-background focus-visible:ring-ring h-9 w-full min-w-0 rounded-md border px-3 text-sm shadow-xs outline-none focus-visible:ring-2'
            type='search'
            name='q'
            defaultValue={q}
            placeholder={t('search')}
            aria-label={t('search')}
            maxLength={100}
          />
          <Button type='submit' variant='outline'>
            <Search className='size-4' aria-hidden />
            {t('searchButton')}
          </Button>
        </form>
        <nav aria-label={t('topic')} className='flex flex-wrap gap-2'>
          <Link href={questionListPath({ difficulty, q })} className={chipClass(!category)}>
            {t('allTopics')}
          </Link>
          {QUESTION_CATEGORIES.map((item) => (
            <Link
              key={item}
              href={questionListPath({ category: item, difficulty, q })}
              className={chipClass(category === item)}
              aria-current={category === item ? 'page' : undefined}
            >
              {tQuestions(`category.${item}`)}
            </Link>
          ))}
        </nav>
        <nav aria-label={t('level')} className='flex flex-wrap gap-2'>
          <Link href={questionListPath({ category, q })} className={chipClass(!difficulty)}>
            {t('allLevels')}
          </Link>
          {DIFFICULTIES.map((item) => (
            <Link
              key={item}
              href={questionListPath({ category, difficulty: item, q })}
              className={chipClass(difficulty === item)}
              aria-current={difficulty === item ? 'page' : undefined}
            >
              {tQuestions(`difficulty.${item}`)}
            </Link>
          ))}
        </nav>
      </div>

      <p className='text-muted-foreground text-sm'>
        {q ? t('resultsFor', { count: meta.total, query: q }) : t('results', { count: meta.total })}
        {hasFilters ? (
          <>
            {' · '}
            <Link href={ROUTES.QUESTIONS} className='underline underline-offset-4'>
              {t('clear')}
            </Link>
          </>
        ) : null}
      </p>

      {items.length ? (
        <ol className='divide-y rounded-xl border' start={(page - 1) * PUBLIC_PAGE_SIZE + 1}>
          {items.map((item) => (
            <li key={item.id} className='space-y-2 p-4'>
              <h2 className='font-medium'>
                <Link
                  href={buildRoute(ROUTES.QUESTION, { slug: questionSlug(item) })}
                  className='underline-offset-4 hover:underline'
                >
                  {item.title}
                </Link>
              </h2>
              <div className='flex flex-wrap items-center gap-1.5'>
                <Badge variant='secondary'>{tQuestions(`category.${item.category}`)}</Badge>
                <LevelBadge difficulty={item.difficulty} label={tQuestions(`difficulty.${item.difficulty}`)} />
                {item.subCategory ? <Badge variant='outline'>{item.subCategory}</Badge> : null}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className='text-muted-foreground rounded-xl border p-8 text-center'>{t('empty')}</p>
      )}

      {meta.total_pages > 1 ? (
        <nav aria-label={t('pagination')} className='flex flex-wrap items-center justify-center gap-1.5'>
          {page > 1 ? (
            <Button variant='outline' size='sm' asChild>
              <Link href={questionListPath({ ...query, page: page - 1 })} rel='prev'>
                {t('previous')}
              </Link>
            </Button>
          ) : null}
          {pageWindow(page, meta.total_pages).map((item, index) =>
            item === null ? (
              <span key={`gap-${index}`} className='text-muted-foreground px-1' aria-hidden>
                …
              </span>
            ) : (
              <Button key={item} variant={item === page ? 'default' : 'outline'} size='sm' asChild>
                <Link
                  href={questionListPath({ ...query, page: item })}
                  aria-current={item === page ? 'page' : undefined}
                >
                  {item}
                </Link>
              </Button>
            )
          )}
          {page < meta.total_pages ? (
            <Button variant='outline' size='sm' asChild>
              <Link href={questionListPath({ ...query, page: page + 1 })} rel='next'>
                {t('next')}
              </Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
