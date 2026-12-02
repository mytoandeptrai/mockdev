import { AlertTriangle, ChevronRight, ExternalLink, Lightbulb, Mic } from 'lucide-react';

import type { IQuestion } from '@/api/questions/type';
import { Markdown } from '@/components/common/markdown';
import { JsonLd } from '@/components/seo/json-ld';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { Link } from '@/i18n/navigation';
import { breadcrumbJsonLd, getAbsoluteUrl, questionArticleJsonLd, toPlainText } from '@/lib/seo';
import { listRelatedQuestions } from '@/lib/server/questions';
import { questionSlug } from '@/utils/question-slug';
import { LevelBadge } from './components/level-badge';
import { questionListPath } from './question-filters';

/** Public page of one question: the prompt, the traps, the answer guide and links to related questions. */
export default async function PublicQuestionPage({ question }: { question: IQuestion }) {
  const { t, locale } = await useTranslationsServer('marketing.questions');
  const { t: tQuestions } = await useTranslationsServer('questions');
  const related = await listRelatedQuestions(question);
  const category = tQuestions(`category.${question.category}`);
  const level = tQuestions(`difficulty.${question.difficulty}`);
  const path = buildRoute(ROUTES.QUESTION, { slug: questionSlug(question) });
  const categoryPath = questionListPath({ category: question.category });
  const crumbs = [
    { name: t('home'), href: ROUTES.LANDING },
    { name: t('title'), href: ROUTES.QUESTIONS },
    { name: category, href: categoryPath },
  ];

  return (
    <article className='mx-auto w-full max-w-3xl space-y-8'>
      <JsonLd
        data={breadcrumbJsonLd([
          ...crumbs.map((crumb) => ({ name: crumb.name, url: getAbsoluteUrl(locale, crumb.href) })),
          { name: question.title, url: getAbsoluteUrl(locale, path) },
        ])}
      />
      <JsonLd
        data={questionArticleJsonLd({
          url: getAbsoluteUrl(locale, path),
          title: question.title,
          description: toPlainText(question.contentMarkdown),
          body: toPlainText(question.sampleAnswer ?? question.contentMarkdown, 5000),
          section: category,
          level,
          keywords: question.tags,
          createdAt: question.createdAt,
          updatedAt: question.updatedAt,
          locale,
        })}
      />

      <nav aria-label={t('breadcrumb')}>
        <ol className='text-muted-foreground flex flex-wrap items-center gap-1 text-sm'>
          {crumbs.map((crumb) => (
            <li key={crumb.href} className='flex items-center gap-1'>
              <Link href={crumb.href} className='hover:text-foreground'>
                {crumb.name}
              </Link>
              <ChevronRight className='size-3.5' aria-hidden />
            </li>
          ))}
        </ol>
      </nav>

      <header className='space-y-3'>
        <h1 className='text-2xl leading-snug font-bold tracking-tight text-balance md:text-3xl'>{question.title}</h1>
        <div className='flex flex-wrap items-center gap-2'>
          <Badge variant='secondary'>{category}</Badge>
          <LevelBadge difficulty={question.difficulty} label={level} />
          {question.subCategory ? <Badge variant='outline'>{question.subCategory}</Badge> : null}
          <time dateTime={question.updatedAt} className='text-muted-foreground text-xs'>
            {t('updated', {
              date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(question.updatedAt)),
            })}
          </time>
        </div>
      </header>

      <section className='space-y-2'>
        <h2 className='text-muted-foreground text-xs font-semibold tracking-wide uppercase'>{t('question')}</h2>
        <Markdown className='text-base'>{question.contentMarkdown}</Markdown>
      </section>

      {question.trapPoints.length ? (
        <section className='space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40'>
          <h2 className='flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300'>
            <AlertTriangle className='size-4' aria-hidden />
            {t('traps')}
          </h2>
          <ul className='list-disc space-y-1 pl-5 text-sm'>
            {question.trapPoints.map((trap) => (
              <li key={trap}>{trap}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className='space-y-3'>
        <h2 className='flex items-center gap-2 text-lg font-semibold'>
          <Lightbulb className='size-4' aria-hidden />
          {t('answer')}
        </h2>
        {question.sampleAnswer ? (
          <Markdown className='text-base'>{question.sampleAnswer}</Markdown>
        ) : (
          <p className='text-muted-foreground text-sm'>{t('noAnswer')}</p>
        )}
      </section>

      {question.tags.length ? (
        <ul aria-label={t('tags')} className='flex flex-wrap gap-1.5'>
          {question.tags.map((tag) => (
            <li key={tag}>
              <Badge variant='outline' className='text-muted-foreground font-normal'>
                #{tag}
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}

      {question.sourceUrl ? (
        <a
          href={question.sourceUrl}
          target='_blank'
          rel='noopener noreferrer nofollow'
          className='text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs underline'
        >
          <ExternalLink className='size-3' aria-hidden />
          {t('source')}
        </a>
      ) : null}

      <aside className='bg-brand flex flex-col items-start gap-3 rounded-2xl p-6'>
        <h2 className='text-xl font-bold'>{t('practiceTitle')}</h2>
        <p className='text-sm opacity-80'>{t('practiceDescription')}</p>
        <Button variant='secondary' asChild>
          {/* Anonymous visitors are sent to the login page by the proxy. */}
          <Link href={{ pathname: ROUTES.INTERVIEW_SETUP, query: { questionId: question.id } }} rel='nofollow'>
            <Mic className='size-4' aria-hidden />
            {t('practice')}
          </Link>
        </Button>
      </aside>

      {related.length ? (
        <section className='space-y-3'>
          <h2 className='text-lg font-semibold'>{t('related', { category })}</h2>
          <ul className='divide-y rounded-xl border'>
            {related.map((item) => (
              <li key={item.id} className='flex items-center justify-between gap-3 p-3'>
                <Link
                  href={buildRoute(ROUTES.QUESTION, { slug: questionSlug(item) })}
                  className='text-sm underline-offset-4 hover:underline'
                >
                  {item.title}
                </Link>
                <LevelBadge difficulty={item.difficulty} label={tQuestions(`difficulty.${item.difficulty}`)} />
              </li>
            ))}
          </ul>
          <Link href={categoryPath} className='inline-block text-sm font-medium underline underline-offset-4'>
            {t('more', { category })}
          </Link>
        </section>
      ) : null}
    </article>
  );
}
