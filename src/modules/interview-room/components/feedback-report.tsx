'use client';

import { CheckCircle2, Quote, XCircle } from 'lucide-react';

import { FEEDBACK_DIMENSIONS, type IInterviewFeedback } from '@/api/interview';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from '@/hooks';
import { cn } from '@/lib/utils';

const scoreColor = (score: number) => {
  if (score >= 7) return 'bg-emerald-500';

  return score >= 4 ? 'bg-amber-500' : 'bg-rose-500';
};

/** Rubric feedback: four scores, findings that quote the candidate, and the improvement roadmap. */
export function FeedbackReport({ feedback }: { feedback: IInterviewFeedback }) {
  const { t } = useTranslations('interview.feedback');
  const scores = FEEDBACK_DIMENSIONS.map((dimension) => feedback.scores[dimension].score);
  const overall = Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10;

  return (
    <div className='space-y-6'>
      <section className='bg-card flex flex-col gap-4 rounded-xl border p-6 md:flex-row md:items-center'>
        <div className='text-center md:w-40'>
          <p className='text-primary text-5xl font-bold'>{overall}</p>
          <p className='text-muted-foreground text-sm'>{t('overall')}</p>
        </div>
        <p className='flex-1 text-sm leading-relaxed'>{feedback.summary}</p>
      </section>

      <section className='grid gap-4 md:grid-cols-2'>
        {FEEDBACK_DIMENSIONS.map((dimension) => {
          const { score, comment } = feedback.scores[dimension];

          return (
            <article key={dimension} className='bg-card space-y-2 rounded-xl border p-4'>
              <div className='flex items-center justify-between'>
                <h3 className='font-semibold'>{t(`dimension.${dimension}`)}</h3>
                <span className='text-sm font-semibold'>{t('outOfTen', { score })}</span>
              </div>
              <div className='bg-muted h-2 overflow-hidden rounded-full'>
                <div className={cn('h-full rounded-full', scoreColor(score))} style={{ width: `${score * 10}%` }} />
              </div>
              <p className='text-muted-foreground text-sm'>{comment}</p>
            </article>
          );
        })}
      </section>

      {feedback.evidence.length ? (
        <section className='space-y-3'>
          <h2 className='text-lg font-semibold'>{t('evidence')}</h2>
          <ul className='space-y-3'>
            {feedback.evidence.map((item) => (
              <li key={`${item.dimension}-${item.quote}`} className='bg-card space-y-2 rounded-xl border p-4'>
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
              <li key={step.title} className='bg-card flex gap-3 rounded-xl border p-4'>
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
