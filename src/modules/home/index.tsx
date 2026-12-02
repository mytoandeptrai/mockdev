'use client';

import { ArrowRight, BookOpen, CheckCircle2, FileText, Mic, Sparkles, TrendingUp } from 'lucide-react';

import { useInterviewStatsQuery, useInterviewsQuery } from '@/api/interview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

const STEPS = [
  { key: 'questions', icon: BookOpen, href: ROUTES.QUESTION_BANK, tone: 'bg-muted text-foreground' },
  { key: 'cv', icon: FileText, href: ROUTES.INTERVIEW_SETUP, tone: 'bg-muted text-foreground' },
  { key: 'interview', icon: Mic, href: ROUTES.INTERVIEW_SETUP, tone: 'bg-muted text-foreground' },
] as const;

/** The dashboard shows the latest interviews; the rest is on the history page. */
const RECENT_COUNT = 5;

const scoreTone = (score: number) => {
  if (score >= 7) return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';

  return score >= 4
    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
    : 'bg-rose-500/10 text-rose-700 dark:text-rose-300';
};

/** Dashboard: hero with the user's numbers, the three steps of the product, then the interview history. */
export default function HomePage({ name }: { name: string }) {
  const { t, locale } = useTranslations('home');
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const { t: tInterview } = useTranslations('interview');
  const { data: recent } = useInterviewsQuery({ page: 1, pageSize: RECENT_COUNT });
  const interviews = recent?.items;

  const { data: totals } = useInterviewStatsQuery();
  const stats = [
    { key: 'interviews', icon: Mic, value: totals?.total ?? 0 },
    { key: 'completed', icon: CheckCircle2, value: totals?.completed ?? 0 },
    { key: 'average', icon: TrendingUp, value: totals?.averageScore?.toFixed(1) ?? '-' },
  ] as const;

  return (
    <>
      <section className='bg-brand relative overflow-hidden rounded-2xl p-6 shadow-lg md:p-8'>
        <div className='bg-dots absolute inset-0 opacity-60' aria-hidden />
        <div className='relative flex flex-wrap items-end justify-between gap-6'>
          <div className='max-w-xl space-y-3'>
            <span className='inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur'>
              <Sparkles className='size-3.5' aria-hidden />
              {t('badge')}
            </span>
            <h1 className='text-2xl leading-tight font-bold md:text-3xl'>{t('greeting', { name })}</h1>
            <p className='text-sm text-white/80'>{t('subtitle')}</p>
            <Button asChild size='lg' variant='secondary' className='mt-2 bg-white text-neutral-900 hover:bg-white/90'>
              <Link href={ROUTES.INTERVIEW_SETUP}>
                <Mic className='size-4' />
                {t('steps.interview.cta')}
              </Link>
            </Button>
          </div>
          <dl className='grid w-full grid-cols-3 gap-3 sm:w-auto'>
            {stats.map(({ key, icon: Icon, value }) => (
              <div key={key} className='rounded-2xl bg-white/12 px-3 py-3 backdrop-blur sm:min-w-28 sm:px-4'>
                <dt className='flex items-start gap-1.5 text-xs text-white/75'>
                  <Icon className='mt-0.5 hidden size-3.5 shrink-0 sm:block' aria-hidden />
                  <span>{t(`stats.${key}`)}</span>
                </dt>
                <dd className='mt-1 text-2xl font-bold tabular-nums'>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className='grid gap-4 md:grid-cols-3'>
        {STEPS.map(({ key, icon: Icon, href, tone }, index) => (
          <Link
            key={key}
            href={href}
            className='surface group hover:border-primary/40 flex flex-col gap-3 p-5 transition-all hover:-translate-y-0.5'
          >
            <div className='flex items-center justify-between'>
              <span className={cn('flex size-11 items-center justify-center rounded-xl', tone)}>
                <Icon className='size-5' aria-hidden />
              </span>
              <span className='text-muted-foreground text-xs font-semibold tracking-wider uppercase'>
                {t('stepLabel', { step: index + 1 })}
              </span>
            </div>
            <h2 className='text-base font-semibold'>{t(`steps.${key}.title`)}</h2>
            <p className='text-muted-foreground flex-1 text-sm leading-relaxed'>{t(`steps.${key}.description`)}</p>
            <span className='text-primary inline-flex items-center gap-1 text-sm font-medium'>
              {t(`steps.${key}.cta`)}
              <ArrowRight className='size-4 transition-transform group-hover:translate-x-1' aria-hidden />
            </span>
          </Link>
        ))}
      </div>

      <section className='space-y-3'>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-lg font-semibold'>{t('history')}</h2>
          {interviews?.length ? (
            <Link href={ROUTES.HISTORY} className='text-primary inline-flex items-center gap-1 text-sm font-medium'>
              {t('viewAll')}
              <ArrowRight className='size-4' aria-hidden />
            </Link>
          ) : null}
        </div>
        {interviews?.length ? (
          <ul className='surface divide-y overflow-hidden'>
            {interviews.map((interview) => (
              <li key={interview.id}>
                <Link
                  href={buildRoute(ROUTES.INTERVIEW_SESSION, { sessionId: interview.id })}
                  className='hover:bg-muted/60 flex items-center gap-4 p-4 transition-colors'
                >
                  <span
                    className={cn(
                      'flex size-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold tabular-nums',
                      interview.overallScore === null
                        ? 'bg-muted text-muted-foreground'
                        : scoreTone(interview.overallScore)
                    )}
                  >
                    {interview.overallScore === null ? (
                      <Mic className='size-5' aria-hidden />
                    ) : (
                      t('score', { score: interview.overallScore })
                    )}
                  </span>
                  <div className='min-w-0 flex-1 space-y-1'>
                    <p className='truncate font-medium'>
                      {interview.questionTitle
                        ? t('practiceOf', { title: interview.questionTitle })
                        : interview.targetRole}
                    </p>
                    <div className='text-muted-foreground flex flex-wrap items-center gap-2 text-xs'>
                      <span>{dateFormat.format(new Date(interview.createdAt))}</span>
                      <Badge variant='secondary'>{tInterview(`mode.${interview.mode}`)}</Badge>
                      <Badge variant='outline'>{tInterview(`status.${interview.status}`)}</Badge>
                    </div>
                  </div>
                  <span className='text-primary hidden items-center gap-1 text-sm font-medium sm:inline-flex'>
                    {t('view')}
                    <ArrowRight className='size-4' aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className='surface flex flex-col items-center gap-3 border-dashed p-10 text-center shadow-none'>
            <span className='bg-muted text-foreground flex size-12 items-center justify-center rounded-full'>
              <Mic className='size-5' aria-hidden />
            </span>
            <p className='text-muted-foreground text-sm'>{t('historyEmpty')}</p>
          </div>
        )}
      </section>
    </>
  );
}
