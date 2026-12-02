'use client';

import { AlertTriangle, Boxes, MessagesSquare, Rocket } from 'lucide-react';

import { type IResumeAnalysis, ROADMAP_PILLARS } from '@/api/resume';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from '@/hooks';

const PILLAR_ICONS = { projectDeepDive: Rocket, systemDesign: Boxes, behavioralStar: MessagesSquare } as const;

/** What the LLM extracted from the CV, then the 3-pillar preparation roadmap. */
export function ResumeAnalysis({ analysis }: { analysis: IResumeAnalysis }) {
  const { t } = useTranslations('interview.setup');

  return (
    <div className='space-y-6'>
      {analysis.summary ? <p className='text-sm'>{analysis.summary}</p> : null}

      <div className='grid gap-4 md:grid-cols-2'>
        <div className='space-y-2'>
          <h3 className='text-sm font-semibold'>{t('techStack')}</h3>
          <div className='flex flex-wrap gap-1.5'>
            {analysis.techStack.length ? (
              analysis.techStack.map((tech) => (
                <Badge key={tech} variant='secondary'>
                  {tech}
                </Badge>
              ))
            ) : (
              <span className='text-muted-foreground text-sm'>{t('none')}</span>
            )}
          </div>
        </div>
        <div className='space-y-2'>
          <h3 className='text-sm font-semibold'>{t('metrics')}</h3>
          {analysis.metrics.length ? (
            <ul className='list-disc space-y-1 pl-5 text-sm'>
              {analysis.metrics.map((metric) => (
                <li key={metric}>{metric}</li>
              ))}
            </ul>
          ) : (
            <span className='text-muted-foreground text-sm'>{t('none')}</span>
          )}
        </div>
      </div>

      {analysis.projects.length ? (
        <div className='space-y-2'>
          <h3 className='text-sm font-semibold'>{t('projects')}</h3>
          <ul className='grid gap-3 md:grid-cols-2'>
            {analysis.projects.map((project) => (
              <li key={project.name} className='bg-muted/40 rounded-xl border p-3 text-sm'>
                <p className='font-medium'>
                  {project.name}
                  {project.role ? <span className='text-muted-foreground font-normal'> · {project.role}</span> : null}
                </p>
                <p className='text-muted-foreground mt-1'>{project.description}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className='space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40'>
        <h3 className='flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300'>
          <AlertTriangle className='size-4' aria-hidden />
          {t('redFlags')}
        </h3>
        {analysis.redFlags.length ? (
          <ul className='list-disc space-y-1 pl-5 text-sm'>
            {analysis.redFlags.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        ) : (
          <p className='text-muted-foreground text-sm'>{t('none')}</p>
        )}
      </div>

      <div className='space-y-3'>
        <h3 className='font-semibold'>{t('roadmap')}</h3>
        <div className='grid gap-4 lg:grid-cols-3'>
          {ROADMAP_PILLARS.map((pillar) => {
            const Icon = PILLAR_ICONS[pillar];
            const { focus, topics, sampleQuestions } = analysis.roadmap[pillar];

            return (
              <article key={pillar} className='bg-muted/30 space-y-3 rounded-xl border p-4'>
                <h4 className='flex items-center gap-2 font-semibold'>
                  <span className='bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg'>
                    <Icon className='size-4' aria-hidden />
                  </span>
                  {t(`pillar.${pillar}`)}
                </h4>
                <p className='text-muted-foreground text-sm'>{focus}</p>
                <ul className='list-disc space-y-1 pl-5 text-sm'>
                  {topics.map((topic) => (
                    <li key={topic}>{topic}</li>
                  ))}
                </ul>
                {sampleQuestions.length ? (
                  <div className='space-y-1 border-t pt-3'>
                    <p className='text-muted-foreground text-xs font-semibold uppercase'>{t('likelyQuestions')}</p>
                    <ul className='space-y-1 text-sm italic'>
                      {sampleQuestions.map((question) => (
                        <li key={question}>“{question}”</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
