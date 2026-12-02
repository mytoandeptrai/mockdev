'use client';

import { Mic, Send, Square } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useTranslations } from '@/hooks';
import { type SpeechError, useSpeechRecognition } from '../hooks/use-speech-recognition';
import { AudioWave } from './audio-wave';

const MIC_ERRORS = {
  permission: 'micError',
  unavailable: 'micUnavailable',
  'no-microphone': 'micMissing',
  failed: 'micFailed',
} as const satisfies Record<SpeechError, string>;

interface Props {
  disabled: boolean;
  speechLang: string;
  /** `onSent` runs once the answer is saved; until then the draft is kept so a failed send can be retried. */
  onSend: (content: string, onSent: () => void) => void;
  /** Called when the microphone opens, so the interviewer's voice can be cut. */
  onListenStart: () => void;
  /** Called while the candidate types or dictates, with whether the microphone is open. */
  onActivity: (isListening: boolean) => void;
}

/** Answer box: dictate with the microphone (when the browser supports it) and/or type, then send. */
export function Composer({ disabled, speechLang, onSend, onListenStart, onActivity }: Props) {
  const { t } = useTranslations('interview.room');
  const [draft, setDraft] = useState('');
  const { isSupported, isListening, interim, error, start, stop } = useSpeechRecognition({
    lang: speechLang,
    onFinal: (text) => setDraft((current) => (current ? `${current} ${text}` : text)),
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: report each change of the answer or the microphone
  useEffect(() => {
    onActivity(isListening);
  }, [draft, interim, isListening]);

  const supportHint = isSupported ? t('voiceHint') : t('voiceUnsupported');

  const send = () => {
    const content = draft.trim();

    if (!content || disabled) return;

    stop();
    // Dictation can still deliver a last phrase while the answer is being sent: keep whatever was added since.
    onSend(content, () =>
      setDraft((current) =>
        current.trim().startsWith(content) ? current.trim().slice(content.length).trim() : current
      )
    );
  };

  const startMic = () => {
    onListenStart();
    start();
  };

  return (
    <div className='space-y-2 border-t p-4'>
      {isListening ? (
        <p className='text-primary flex items-center gap-3 text-sm' role='status'>
          <AudioWave active className='h-5' />
          <span className='truncate'>{interim || t('listening')}</span>
        </p>
      ) : null}
      <div className='flex items-end gap-2'>
        <Textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) send();
          }}
          placeholder={t('answerPlaceholder')}
          aria-label={t('answerLabel')}
          rows={3}
          maxLength={6000}
          disabled={disabled}
          className='max-h-48 min-h-20 resize-none'
        />
        <Button type='button' size='icon' onClick={send} disabled={disabled || !draft.trim()} aria-label={t('send')}>
          <Send className='size-4' />
        </Button>
      </div>
      {isSupported ? (
        <div className='flex flex-wrap items-center gap-2'>
          <Button type='button' size='sm' variant='outline' onClick={startMic} disabled={disabled || isListening}>
            <Mic className='size-4' />
            {t('startMic')}
          </Button>
          <Button type='button' size='sm' variant='destructive' onClick={stop} disabled={!isListening}>
            <Square className='size-4' />
            {t('stopMic')}
          </Button>
        </div>
      ) : null}
      {error ? (
        <p className='text-destructive text-xs' role='alert'>
          {t(MIC_ERRORS[error])}
        </p>
      ) : (
        <p className='text-muted-foreground text-xs'>{supportHint}</p>
      )}
    </div>
  );
}
