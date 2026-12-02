'use client';

import { Briefcase, CheckCircle2, CircleDashed, CircleMinus, Lightbulb, Quote, XCircle } from 'lucide-react';

import { FEEDBACK_DIMENSIONS, type IInterviewFeedback, type JobRequirementLevel } from '@/api/interview';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from '@/hooks';
import { cn } from '@/lib/utils';

const scoreColor = (score: number) => {
  if (score >= 7) return 'bg-emerald-500';

  return score >= 4 ? 'bg-amber-500' : 'bg-rose-500';
};

const LEVEL_ICONS: Record<JobRequirementLevel, React.ReactNode> = {
  met: <CheckCircle2 className='size-4 text-emerald-600' aria-hidden />,
  partial: <CircleMinus className='size-4 text-amber-600' aria-hidden />,
  not_shown: <CircleDashed className='text-muted-foreground size-4' aria-hidden />,
};

/** Rubric feedback: four scores, findings that quote the candidate, and the improvement roadmap. */
export function FeedbackReport({ feedback, hintsUsed }: { feedback: IInterviewFeedback; hintsUsed: number }) {
  const { t } = useTranslations('interview.feedback');
  const scores = FEEDBACK_DIMENSIONS.map((dimension) => feedback.scores[dimension].score);
  const overall = Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10;

  return (
    <div className='space-y-6'>
      <section className='surface flex flex-col items-center gap-6 p-6 md:flex-row'>
        <div className='flex shrink-0 flex-col items-center gap-2'>
          <div
            className='flex size-32 items-center justify-center rounded-full'
            style={{
              background: `conic-gradient(var(--primary) ${overall * 36}deg, var(--muted) 0deg)`,
            }}
          >
            <p className='bg-card flex size-[6.5rem] items-center justify-center rounded-full text-4xl font-bold tabular-nums'>
              {overall}
            </p>
          </div>
          <p className='text-muted-foreground text-sm'>{t('overall')}</p>
        </div>
        <div className='flex-1 space-y-3'>
          <p className='leading-relaxed'>{feedback.summary}</p>
          <p className='text-muted-foreground flex items-center gap-1.5 text-sm'>
            <Lightbulb className='size-4 shrink-0' aria-hidden />
            {t('hintsUsed', { count: hintsUsed })}
          </p>
        </div>
      </section>

      <section className='grid gap-4 md:grid-cols-2'>
        {FEEDBACK_DIMENSIONS.map((dimension) => {
          const { score, comment } = feedback.scores[dimension];

          return (
            <article key={dimension} className='surface space-y-2 p-4'>
              <div className='flex items-center justify-between'>
                <h3 className='font-semibold'>{t(`dimension.${dimension}`)}</h3>
                <span className='text-sm font-semibold tabular-nums'>{t('outOfTen', { score })}</span>
              </div>
              <div className='bg-muted h-2 overflow-hidden rounded-full'>
                <div className={cn('h-full rounded-full', scoreColor(score))} style={{ width: `${score * 10}%` }} />
              </div>
              <p className='text-muted-foreground text-sm'>{comment}</p>
            </article>
          );
        })}
      </section>

      {feedback.jobAssessment.length ? (
        <section className='space-y-3'>
          <h2 className='flex items-center gap-2 text-lg font-semibold'>
            <Briefcase className='size-5' aria-hidden />
            {t('job.title')}
          </h2>
          <p className='text-muted-foreground text-sm'>
            {t('job.summary', {
              met: feedback.jobAssessment.filter(({ level }) => level === 'met').length,
              total: feedback.jobAssessment.length,
            })}
          </p>
          <ul className='surface divide-y'>
            {feedback.jobAssessment.map((item) => (
              <li key={item.requirement} className='flex gap-3 p-4'>
                <span className='mt-0.5 shrink-0'>{LEVEL_ICONS[item.level]}</span>
                <div className='min-w-0 flex-1 space-y-1'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <p className='font-medium'>{item.requirement}</p>
                    <Badge variant={item.level === 'met' ? 'default' : 'outline'}>{t(`job.level.${item.level}`)}</Badge>
                  </div>
                  {item.comment ? <p className='text-muted-foreground text-sm'>{item.comment}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {feedback.evidence.length ? (
        <section className='space-y-3'>
          <h2 className='text-lg font-semibold'>{t('evidence')}</h2>
          <ul className='space-y-3'>
            {feedback.evidence.map((item) => (
              <li key={`${item.dimension}-${item.quote}`} className='surface space-y-2 p-4'>
                <div className='flex flex-wrap items-center gap-2'>
                  {item.verdict === 'strength' ? (
                    <CheckCircle2 className='size-4 text-emerald-600' aria-hidden />
                  ) : (
                    <XCircle className='size-4 text-rose-600' aria-hidden />
                  )}
                  <span className='text-sm font-medium'>{t(`verdict.${item.verdict}`)}</span>
                  <Badge variant='secondary'>{t(`dimension.${item.dimension}`)}</Badge>
                </div>
                <blockquote className='border-primary/40 flex gap-2 border-l-2 pl-3 text-sm italic'>
                  <Quote className='text-muted-foreground mt-0.5 size-3 shrink-0' aria-hidden />
                  {item.quote}
                </blockquote>
                <p className='text-muted-foreground text-sm'>{item.comment}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {feedback.detailedRoadmap.length ? (
        <section className='space-y-3'>
          <h2 className='text-lg font-semibold'>{t('roadmap')}</h2>
          <ol className='space-y-3'>
            {feedback.detailedRoadmap.map((step, index) => (
              <li key={step.title} className='surface flex gap-3 p-4'>
                <span className='bg-primary/10 text-primary flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold'>
                  {index + 1}
                </span>
                <div className='space-y-1'>
                  <p className='font-medium'>{step.title}</p>
                  <ul className='text-muted-foreground list-disc space-y-1 pl-5 text-sm'>
                    {step.actions.map((action) => (
                      <li key={action}>{action}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
