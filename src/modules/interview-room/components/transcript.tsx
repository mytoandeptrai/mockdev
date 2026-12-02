'use client';

import { Bot, Lightbulb, User } from 'lucide-react';
import { useEffect, useRef } from 'react';

import type { IInterviewMessage } from '@/api/interview';
import { useTranslations } from '@/hooks';
import { cn } from '@/lib/utils';
import { SaveQuestionButton } from '@/modules/saved-questions/components/save-button';

interface Props {
  messages: IInterviewMessage[];
  isThinking: boolean;
  /** The viewer's own interview: each interviewer question can be kept in their saved questions. */
  savable?: boolean;
}

export function Transcript({ messages, isThinking, savable = false }: Props) {
  const { t } = useTranslations('interview.room');
  const endRef = useRef<HTMLDivElement>(null);
  const count = messages.length;
  const hintCount = messages.filter(({ hint }) => hint.length).length;

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll when a message or hint arrives or the typing state flips
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [count, hintCount, isThinking]);

  return (
    <div className='flex-1 space-y-5 overflow-y-auto p-4 md:p-6' role='log' aria-live='polite'>
      {messages.map((message) => {
        const isAi = message.role === 'AI';

        return (
          <div key={message.id} className={cn('flex items-start gap-2.5', !isAi && 'flex-row-reverse')}>
            <span
              className={cn(
                'mt-5 flex size-8 shrink-0 items-center justify-center rounded-full',
                isAi ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              )}
              aria-hidden
            >
              {isAi ? <Bot className='size-4' /> : <User className='size-4' />}
            </span>
            <div className={cn('flex max-w-[82%] flex-col gap-1', isAi ? 'items-start' : 'items-end')}>
              <span className='text-muted-foreground text-xs'>{isAi ? t('interviewer') : t('you')}</span>
              <p
                className={cn(
                  'rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
                  isAi ? 'bg-muted rounded-bl-sm' : 'bg-primary text-primary-foreground rounded-br-sm'
                )}
              >
                {message.content}
              </p>
              {message.hint.length ? (
                <div className='w-full space-y-1.5 rounded-xl border border-dashed px-4 py-3 text-sm'>
                  <p className='flex items-center gap-1.5 font-medium'>
                    <Lightbulb className='size-4' aria-hidden />
                    {t('hint.title')}
                  </p>
                  <ul className='text-muted-foreground list-disc space-y-1 pl-5'>
                    {message.hint.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {isAi && savable ? <SaveQuestionButton messageId={message.id} compact /> : null}
            </div>
          </div>
        );
      })}
      {isThinking ? (
        <p className='text-muted-foreground flex items-center gap-2.5 text-sm' role='status'>
          <span className='bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-full'>
            <Bot className='size-4' aria-hidden />
          </span>
          <span className='animate-pulse'>{t('thinking')}</span>
        </p>
      ) : null}
      <div ref={endRef} />
    </div>
  );
}
