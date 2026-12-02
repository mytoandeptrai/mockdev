'use client';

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
    <div className='flex-1 space-y-4 overflow-y-auto p-4' role='log' aria-live='polite'>
      {messages.map((message) => {
        const isAi = message.role === 'AI';

        return (
          <div key={message.id} className={cn('flex flex-col gap-1', isAi ? 'items-start' : 'items-end')}>
            <span className='text-muted-foreground text-xs'>{isAi ? t('interviewer') : t('you')}</span>
            <p
              className={cn(
                'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
                isAi ? 'bg-muted rounded-tl-sm' : 'bg-primary text-primary-foreground rounded-tr-sm'
              )}
            >
              {message.content}
            </p>
          </div>
        );
      })}
      {isThinking ? <p className='text-muted-foreground animate-pulse text-sm'>{t('thinking')}</p> : null}
      <div ref={endRef} />
    </div>
  );
}
