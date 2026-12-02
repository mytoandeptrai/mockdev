'use client';

import { Mic, Send, Square } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useTranslations } from '@/hooks';
import { useSpeechRecognition } from '../hooks/use-speech-recognition';
import { AudioWave } from './audio-wave';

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

  const toggleMic = () => {
    if (isListening) return stop();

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
        <div className='flex flex-col gap-2'>
          {isSupported ? (
            <Button
              type='button'
              size='icon'
              variant={isListening ? 'destructive' : 'outline'}
              onClick={toggleMic}
              disabled={disabled}
              aria-label={isListening ? t('stopMic') : t('startMic')}
              title={isListening ? t('stopMic') : t('startMic')}
            >
              {isListening ? <Square className='size-4' /> : <Mic className='size-4' />}
            </Button>
          ) : null}
          <Button type='button' size='icon' onClick={send} disabled={disabled || !draft.trim()} aria-label={t('send')}>
            <Send className='size-4' />
          </Button>
        </div>
      </div>
      <p className='text-muted-foreground text-xs'>{error ? t('micError') : supportHint}</p>
    </div>
  );
}
