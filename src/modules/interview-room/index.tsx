'use client';

import { Clock, Loader, Mic, Plus, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import {
  useFinishInterviewMutation,
  useInterviewHintMutation,
  useInterviewQuery,
  useSendInterviewMessageMutation,
} from '@/api/interview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { DifficultyBadge } from '@/modules/questions/components/question-badges';
import { AudioWave } from './components/audio-wave';
import { Composer } from './components/composer';
import { FeedbackReport } from './components/feedback-report';
import { HintBar } from './components/hint-bar';
import { Transcript } from './components/transcript';
import { formatClock, useCountdown } from './hooks/use-countdown';
import { useSpeechSynthesis } from './hooks/use-speech-synthesis';

const SPEECH_LANG: Record<string, string> = { en: 'en-US', vi: 'vi-VN' };
const LOW_TIME_SECONDS = 120;

export default function InterviewRoomPage({ sessionId }: { sessionId: string }) {
  const { t, locale } = useTranslations('interview');
  const speechLang = SPEECH_LANG[locale] ?? 'en-US';
  const { data: session, isLoading, isError } = useInterviewQuery(sessionId);
  const send = useSendInterviewMessageMutation();
  const finish = useFinishInterviewMutation();
  const hint = useInterviewHintMutation();
  const [activity, setActivity] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const { isSupported: canSpeak, isSpeaking, speak, cancel } = useSpeechSynthesis(speechLang);
  const [isVoiceOn, setIsVoiceOn] = useState(true);
  const spokenIdRef = useRef<string | null>(null);
  const finishRequestedRef = useRef(false);

  const isCompleted = session?.status === 'COMPLETED';
  const hasStarted = Boolean(session?.messages.length);
  const secondsLeft = useCountdown(session?.startedAt ?? null, session?.durationMinutes ?? 0, !isCompleted);
  const lastMessage = session?.messages.at(-1);

  // Read the interviewer's newest turn aloud, once. Turns that were already there on page load stay silent.
  useEffect(() => {
    if (lastMessage?.role !== 'AI') return;
    if (spokenIdRef.current === null && !send.isSuccess) {
      spokenIdRef.current = lastMessage.id;

      return;
    }
    if (spokenIdRef.current === lastMessage.id) return;

    spokenIdRef.current = lastMessage.id;
    if (isVoiceOn) speak(lastMessage.content);
  }, [lastMessage, isVoiceOn, speak, send.isSuccess]);

  const { mutate: finishInterview } = finish;
  const shouldFinish =
    Boolean(session) && !isCompleted && hasStarted && !send.isPending && (session?.isWrappedUp || secondsLeft === 0);

  // The interviewer closed the session, or time ran out: generate the feedback (once; a failure offers a retry).
  useEffect(() => {
    if (!shouldFinish || finishRequestedRef.current) return;

    finishRequestedRef.current = true;
    finishInterview({ id: sessionId, locale });
  }, [shouldFinish, finishInterview, sessionId, locale]);

  if (isLoading) return <Loader className='text-muted-foreground mx-auto mt-20 size-6 animate-spin' />;
  if (isError || !session) return <p className='text-destructive text-sm'>{t('room.loadError')}</p>;

  const isAiUnavailable = (send.error?.details as { code?: string } | undefined)?.code === 'ai_unavailable';
  const sendError = t(isAiUnavailable ? 'room.aiUnavailable' : 'room.sendError');

  const endNow = () => {
    cancel();
    finishRequestedRef.current = true;
    finishInterview({ id: sessionId, locale });
  };

  const header = (
    <div className='flex flex-wrap items-center justify-between gap-3'>
      <div className='space-y-1'>
        <h1 className='text-xl font-bold'>{session.questionTitle ?? session.targetRole}</h1>
        <div className='flex flex-wrap gap-2'>
          <Badge variant='secondary'>{t(`mode.${session.mode}`)}</Badge>
          <DifficultyBadge difficulty={session.targetLevel} />
          <Badge variant='outline'>{t(`status.${session.status}`)}</Badge>
          {session.hasJobDescription ? <Badge variant='outline'>{t('jd.badge')}</Badge> : null}
        </div>
      </div>
      {isCompleted ? (
        <Button asChild>
          <Link href={ROUTES.INTERVIEW_SETUP}>
            <Plus className='size-4' />
            {t('room.newInterview')}
          </Link>
        </Button>
      ) : null}
    </div>
  );

  if (isCompleted) {
    return (
      <>
        {header}
        {session.feedback ? (
          <FeedbackReport feedback={session.feedback} hintsUsed={session.hintsUsed} />
        ) : (
          <p className='text-muted-foreground text-sm'>{t('feedback.none')}</p>
        )}
        {session.messages.length ? (
          <details className='surface'>
            <summary className='cursor-pointer p-4 font-semibold'>{t('feedback.transcript')}</summary>
            <Transcript messages={session.messages} isThinking={false} savable />
          </details>
        ) : null}
      </>
    );
  }

  if (!hasStarted) {
    return (
      <>
        {header}
        <section className='surface mx-auto flex w-full max-w-xl flex-col items-center gap-4 p-10 text-center'>
          <span className='bg-primary text-primary-foreground flex size-16 items-center justify-center rounded-2xl shadow-md'>
            <Mic className='size-6' aria-hidden />
          </span>
          <h2 className='text-lg font-semibold'>{t('room.readyTitle')}</h2>
          <p className='text-muted-foreground text-sm'>{t('room.readyHint', { minutes: session.durationMinutes })}</p>
          {send.isError ? (
            <p role='alert' className='text-destructive text-sm'>
              {sendError}
            </p>
          ) : null}
          <Button size='lg' onClick={() => send.mutate({ id: sessionId, locale })} disabled={send.isPending}>
            {send.isPending ? <Loader className='size-4 animate-spin' /> : null}
            {send.isPending ? t('room.connecting') : t('room.begin')}
          </Button>
        </section>
      </>
    );
  }

  const isGeneratingFeedback = finish.isPending;
  // A failed opening request is not an error once the greeting is there (it was saved by an earlier request).
  const isAnswerFailed = send.isError && send.variables?.content !== undefined;
  const isBusy = send.isPending || isGeneratingFeedback || session.isWrappedUp || secondsLeft === 0;

  return (
    <>
      {header}
      <section className='surface flex h-[calc(100dvh-14rem)] min-h-[28rem] flex-col overflow-hidden'>
        <div className='bg-muted/40 flex flex-wrap items-center justify-between gap-3 border-b p-4'>
          <div className='text-primary flex items-center gap-3'>
            <AudioWave active={isSpeaking} />
            <div className='text-foreground text-sm'>
              <p className='font-semibold'>{t('room.interviewer')}</p>
              <p className='text-muted-foreground text-xs'>
                {t(`phase.${session.phase}`)} · {t('room.turn', { turn: session.turn, total: session.totalTurns })}
              </p>
            </div>
          </div>
          <div className='flex items-center gap-2'>
            {secondsLeft !== null ? (
              <span
                role='timer'
                aria-label={t('room.timeLeft')}
                className={cn(
                  'bg-card flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums',
                  secondsLeft <= LOW_TIME_SECONDS && 'border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950'
                )}
              >
                <Clock className='size-4' aria-hidden />
                {formatClock(secondsLeft)}
              </span>
            ) : null}
            {canSpeak ? (
              <Button
                variant='outline'
                size='icon'
                aria-pressed={isVoiceOn}
                aria-label={isVoiceOn ? t('room.muteVoice') : t('room.unmuteVoice')}
                title={isVoiceOn ? t('room.muteVoice') : t('room.unmuteVoice')}
                onClick={() => {
                  if (isVoiceOn) cancel();
                  setIsVoiceOn(!isVoiceOn);
                }}
              >
                {isVoiceOn ? <Volume2 className='size-4' /> : <VolumeX className='size-4' />}
              </Button>
            ) : null}
            <Button variant='outline' onClick={endNow} disabled={isGeneratingFeedback || send.isPending}>
              {t('room.end')}
            </Button>
          </div>
        </div>

        <Transcript messages={session.messages} isThinking={send.isPending} savable />

        {isGeneratingFeedback ? (
          <p className='flex items-center gap-2 border-t p-4 text-sm' role='status'>
            <Loader className='text-primary size-4 animate-spin' />
            {t('room.generatingFeedback')}
          </p>
        ) : null}
        {!isGeneratingFeedback && finish.isError ? (
          <div className='flex flex-wrap items-center justify-between gap-3 border-t p-4'>
            <p role='alert' className='text-destructive text-sm'>
              {t('room.feedbackError')}
            </p>
            <Button onClick={endNow}>{t('room.retryFeedback')}</Button>
          </div>
        ) : null}
        {!isGeneratingFeedback && !finish.isError ? (
          <>
            {isAnswerFailed ? (
              <p role='alert' className='text-destructive px-4 pt-2 text-sm'>
                {sendError}
              </p>
            ) : null}
            {lastMessage?.role === 'AI' ? (
              <HintBar
                questionId={lastMessage.id}
                isUsed={lastMessage.hint.length > 0}
                isPending={hint.isPending}
                isError={hint.isError}
                disabled={isBusy}
                activity={activity}
                isPaused={isSpeaking || isListening}
                onRequest={() => hint.mutate({ id: sessionId, locale })}
              />
            ) : null}
            <Composer
              sessionId={sessionId}
              locale={locale}
              disabled={isBusy}
              speechLang={speechLang}
              onListenStart={cancel}
              onActivity={(listening) => {
                setIsListening(listening);
                setActivity((current) => current + 1);
              }}
              onSend={(content, onSent) => {
                cancel();
                hint.reset();
                send.mutate({ id: sessionId, content, locale }, { onSuccess: onSent });
              }}
            />
          </>
        ) : null}
      </section>
    </>
  );
}
