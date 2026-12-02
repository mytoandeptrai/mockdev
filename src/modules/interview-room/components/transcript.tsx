'use client';

import { Bot, User } from 'lucide-react';
import { useEffect, useRef } from 'react';

import type { IInterviewMessage } from '@/api/interview';
import { useTranslations } from '@/hooks';
import { cn } from '@/lib/utils';

export function Transcript({ messages, isThinking }: { messages: IInterviewMessage[]; isThinking: boolean }) {
  const { t } = useTranslations('interview.room');
  const endRef = useRef<HTMLDivElement>(null);
  const count = messages.length;

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll when a message arrives or the typing state flips
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [count, isThinking]);

  return (
    <div className='flex-1 space-y-5 overflow-y-auto p-4 md:p-6' role='log' aria-live='polite'>
      {messages.map((message) => {
        const isAi = message.role === 'AI';

        return (
          <div key={message.id} className={cn('flex items-end gap-2.5', !isAi && 'flex-row-reverse')}>
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-full',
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
