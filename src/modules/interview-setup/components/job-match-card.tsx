'use client';

import { BookOpen, CheckCircle2, CircleAlert, ListChecks } from 'lucide-react';

import type { IJobMatch } from '@/api/interview';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from '@/hooks';

function Group({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className='space-y-2'>
      <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
        {icon}
        {title}
      </h3>
      {children}
    </div>
  );
}

/** How the CV lines up with the job description: fit, what is missing and what to revise. */
export function JobMatchCard({ match }: { match: IJobMatch }) {
  const { t } = useTranslations('interview.jd');

  return (
    <div className='bg-muted/40 space-y-5 rounded-xl border p-4'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center'>
        {match.fitScore === null ? null : (
          <div className='flex shrink-0 flex-col items-center'>
            <div
              className='flex size-20 items-center justify-center rounded-full'
              style={{ background: `conic-gradient(var(--primary) ${match.fitScore * 3.6}deg, var(--muted) 0deg)` }}
            >
              <p className='bg-card flex size-16 items-center justify-center rounded-full text-xl font-bold tabular-nums'>
                {Math.round(match.fitScore)}%
              </p>
            </div>
            <p className='text-muted-foreground mt-1 text-xs'>{t('fit')}</p>
          </div>
        )}
        <div className='space-y-1'>
          {match.jobTitle ? <p className='font-semibold'>{match.jobTitle}</p> : null}
          <p className='text-muted-foreground text-sm'>{match.summary}</p>
          {match.fitScore === null ? <p className='text-muted-foreground text-xs'>{t('noCv')}</p> : null}
        </div>
      </div>
      <div className='grid gap-5 md:grid-cols-2'>
        <Group icon={<ListChecks className='size-4' aria-hidden />} title={t('requirements')}>
          <ul className='text-muted-foreground list-disc space-y-1 pl-5 text-sm'>
            {match.requirements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Group>
        <Group icon={<BookOpen className='size-4' aria-hidden />} title={t('topics')}>
          <ul className='text-muted-foreground list-disc space-y-1 pl-5 text-sm'>
            {match.topicsToReview.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Group>
        {match.missingSkills.length ? (
          <Group icon={<CircleAlert className='size-4 text-amber-600' aria-hidden />} title={t('missing')}>
            <div className='flex flex-wrap gap-1.5'>
              {match.missingSkills.map((item) => (
                <Badge key={item} variant='outline' className='h-auto text-left whitespace-normal'>
                  {item}
                </Badge>
              ))}
            </div>
          </Group>
        ) : null}
        {match.matchedSkills.length ? (
          <Group icon={<CheckCircle2 className='size-4 text-emerald-600' aria-hidden />} title={t('matched')}>
            <div className='flex flex-wrap gap-1.5'>
              {match.matchedSkills.map((item) => (
                <Badge key={item} variant='secondary' className='h-auto text-left whitespace-normal'>
                  {item}
                </Badge>
              ))}
            </div>
          </Group>
        ) : null}
      </div>
    </div>
  );
}
