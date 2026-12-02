'use client';

import { ArrowRight, BookOpen, FileText, Mic } from 'lucide-react';

import { useInterviewsQuery } from '@/api/interview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';

const STEPS = [
  { key: 'questions', icon: BookOpen, href: ROUTES.QUESTIONS },
  { key: 'cv', icon: FileText, href: ROUTES.INTERVIEW_SETUP },
  { key: 'interview', icon: Mic, href: ROUTES.INTERVIEW_SETUP },
] as const;

/** Dashboard: the three steps of the product, then the user's interview history. */
export default function HomePage({ name }: { name: string }) {
  const { t, locale } = useTranslations('home');
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const { t: tInterview } = useTranslations('interview');
  const { data: interviews } = useInterviewsQuery();

  return (
    <>
      <div className='space-y-1'>
        <h1 className='text-2xl font-bold'>{t('greeting', { name })}</h1>
        <p className='text-muted-foreground text-sm'>{t('subtitle')}</p>
      </div>

      <div className='grid gap-4 md:grid-cols-3'>
        {STEPS.map(({ key, icon: Icon, href }) => (
          <article key={key} className='bg-card flex flex-col gap-3 rounded-xl border p-5 shadow-xs'>
            <span className='bg-primary/10 text-primary flex size-10 items-center justify-center rounded-lg'>
              <Icon className='size-5' aria-hidden />
            </span>
            <h2 className='font-semibold'>{t(`steps.${key}.title`)}</h2>
            <p className='text-muted-foreground flex-1 text-sm'>{t(`steps.${key}.description`)}</p>
            <Button asChild variant={key === 'interview' ? 'default' : 'outline'} className='w-fit'>
              <Link href={href}>
                {t(`steps.${key}.cta`)}
                <ArrowRight className='size-4' />
              </Link>
            </Button>
          </article>
        ))}
      </div>

      <section className='space-y-3'>
        <h2 className='text-lg font-semibold'>{t('history')}</h2>
        {interviews?.length ? (
          <ul className='bg-card divide-y rounded-xl border'>
            {interviews.map((interview) => (
              <li key={interview.id} className='flex flex-wrap items-center justify-between gap-3 p-4'>
                <div className='min-w-0 space-y-1'>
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
                <div className='flex items-center gap-3'>
                  {interview.overallScore !== null ? (
                    <span className='text-primary font-semibold'>{t('score', { score: interview.overallScore })}</span>
                  ) : null}
                  <Button asChild variant='outline' size='sm'>
                    <Link href={buildRoute(ROUTES.INTERVIEW_SESSION, { sessionId: interview.id })}>{t('view')}</Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className='text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm'>
            {t('historyEmpty')}
          </p>
        )}
      </section>
    </>
  );
}
