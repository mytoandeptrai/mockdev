'use client';

import { AlertTriangle, ExternalLink, Lightbulb, Loader, Mic } from 'lucide-react';

import { useQuestionQuery } from '@/api/questions';
import { Markdown } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';
import { SaveQuestionButton } from '@/modules/saved-questions/components/save-button';
import { CategoryBadge, DifficultyBadge } from './question-badges';

interface Props {
  questionId: string | null;
  onClose: () => void;
  /** Admin preview: reads unapproved questions too and hides the practice CTA. */
  admin?: boolean;
}

/** Side drawer with the full question: prompt, traps to avoid, answer guideline and the practice CTA. */
export function QuestionDetailSheet({ questionId, onClose, admin = false }: Props) {
  const { t } = useTranslations('questions.detail');
  const { data: question, isLoading, isError } = useQuestionQuery(questionId, { admin });

  return (
    <Sheet open={Boolean(questionId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='flex w-full flex-col gap-0 p-0 sm:max-w-2xl'>
        <SheetHeader className='border-b p-6 text-left'>
          <SheetTitle className='pr-6 text-xl leading-snug'>{question?.title ?? t('view')}</SheetTitle>
          <SheetDescription asChild>
            <div className='flex flex-wrap items-center gap-2 pt-1'>
              {question ? (
                <>
                  <CategoryBadge category={question.category} />
                  <DifficultyBadge difficulty={question.difficulty} />
                  {question.subCategory ? <Badge variant='outline'>{question.subCategory}</Badge> : null}
                </>
              ) : null}
            </div>
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 space-y-6 overflow-y-auto p-6'>
          {isLoading ? <Loader className='text-muted-foreground mx-auto size-6 animate-spin' /> : null}
          {isError ? <p className='text-destructive text-sm'>{t('loadError')}</p> : null}
          {question ? (
            <>
              <section className='space-y-2'>
                <h3 className='text-muted-foreground text-xs font-semibold tracking-wide uppercase'>{t('question')}</h3>
                <Markdown>{question.contentMarkdown}</Markdown>
              </section>

              <section className='space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40'>
                <h3 className='flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300'>
                  <AlertTriangle className='size-4' aria-hidden />
                  {t('traps')}
                </h3>
                {question.trapPoints.length ? (
                  <ul className='list-disc space-y-1 pl-5 text-sm'>
                    {question.trapPoints.map((trap) => (
                      <li key={trap}>{trap}</li>
                    ))}
                  </ul>
                ) : (
                  <p className='text-muted-foreground text-sm'>{t('noTraps')}</p>
                )}
              </section>

              <section className='space-y-2'>
                <h3 className='flex items-center gap-2 text-sm font-semibold'>
                  <Lightbulb className='text-primary size-4' aria-hidden />
                  {t('answer')}
                </h3>
                {question.sampleAnswer ? (
                  <Markdown>{question.sampleAnswer}</Markdown>
                ) : (
                  <p className='text-muted-foreground text-sm'>{t('noAnswer')}</p>
                )}
              </section>

              {question.tags.length ? (
                <div className='flex flex-wrap gap-1.5'>
                  {question.tags.map((tag) => (
                    <Badge key={tag} variant='outline' className='text-muted-foreground font-normal'>
                      #{tag}
                    </Badge>
                  ))}
                </div>
              ) : null}

              {question.sourceUrl ? (
                <a
                  href={question.sourceUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs underline'
                >
                  <ExternalLink className='size-3' aria-hidden />
                  {t('source')}
                </a>
              ) : null}
            </>
          ) : null}
        </div>

        {question && !admin ? (
          <SheetFooter className='flex-col gap-2 border-t p-4 sm:flex-row'>
            <SaveQuestionButton questionId={question.id} className='sm:flex-1' />
            <Button asChild size='lg' className='sm:flex-1'>
              <Link href={{ pathname: ROUTES.INTERVIEW_SETUP, query: { questionId: question.id } }}>
                <Mic className='size-4' />
                {t('practice')}
              </Link>
            </Button>
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
