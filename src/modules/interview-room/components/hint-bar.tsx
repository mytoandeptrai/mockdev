'use client';

import { Lightbulb, Loader, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useTranslations } from '@/hooks';

/** How long the candidate may stay silent on a question before a hint is offered. */
export const HINT_IDLE_MS = 60_000;

interface Props {
  /** Id of the interviewer turn being answered: the offer and its dismissal are per question. */
  questionId: string;
  isUsed: boolean;
  isPending: boolean;
  isError: boolean;
  disabled: boolean;
  /** Changes every time the candidate types or dictates: restarts the silence timer. */
  activity: number;
  /** The interviewer is still speaking or the candidate is dictating: silence is not counted. */
  isPaused: boolean;
  onRequest: () => void;
}

/** Hint control above the answer box: a button, plus an offer that appears after a minute of silence. */
export function HintBar({ questionId, isUsed, isPending, isError, disabled, activity, isPaused, onRequest }: Props) {
  const { t } = useTranslations('interview.room.hint');
  const [offeredFor, setOfferedFor] = useState<string | null>(null);
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  const canAsk = !isUsed && !isPending && !disabled;
  const isOffered = canAsk && offeredFor === questionId && dismissedFor !== questionId;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `activity` restarts the silence timer
  useEffect(() => {
    if (!canAsk || isPaused) return;

    const timer = setTimeout(() => setOfferedFor(questionId), HINT_IDLE_MS);

    // Typing or dictating again withdraws an offer that is already showing.
    return () => {
      clearTimeout(timer);
      setOfferedFor(null);
    };
  }, [canAsk, isPaused, questionId, activity]);

  if (isUsed) return <p className='text-muted-foreground px-4 pt-3 text-xs'>{t('used')}</p>;

  return (
    <div className='flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3' role={isOffered ? 'status' : undefined}>
      <Button
        type='button'
        size='sm'
        variant={isOffered ? 'default' : 'outline'}
        onClick={onRequest}
        disabled={!canAsk}
      >
        {isPending ? <Loader className='size-4 animate-spin' /> : <Lightbulb className='size-4' />}
        {isPending ? t('loading') : t('get')}
      </Button>
      <p className={isError ? 'text-destructive text-xs' : 'text-muted-foreground text-xs'}>
        {isError ? t('error') : t(isOffered ? 'offer' : 'note')}
      </p>
      {isOffered ? (
        <Button
          type='button'
          size='icon'
          variant='ghost'
          className='ml-auto size-7'
          onClick={() => setDismissedFor(questionId)}
          aria-label={t('dismiss')}
        >
          <X className='size-4' />
        </Button>
      ) : null}
    </div>
  );
}
