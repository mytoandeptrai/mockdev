'use client';

import { Loader, Mic, Send, Square } from 'lucide-react';
import { useEffect, useState } from 'react';

import { getApiErrorCode } from '@/api/billing';
import { useTranscribeAnswerMutation } from '@/api/interview';
import { DEFAULT_VOICE_INPUT_MODE, useAppSettingsQuery, VOICE_RECORDING_MAX_SECONDS } from '@/api/settings';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useTranslations } from '@/hooks';
import { useAudioRecorder } from '../hooks/use-audio-recorder';
import { formatClock } from '../hooks/use-countdown';
import { type SpeechError, useSpeechRecognition } from '../hooks/use-speech-recognition';
import { AudioWave } from './audio-wave';

const MIC_ERRORS = {
  permission: 'micError',
  unavailable: 'micUnavailable',
  'no-microphone': 'micMissing',
  failed: 'micFailed',
} as const satisfies Record<SpeechError, string>;

const TRANSCRIBE_ERRORS: Record<string, 'transcribeRateLimit' | 'transcribeTooLong'> = {
  voice_rate_limit: 'transcribeRateLimit',
  recording_too_large: 'transcribeTooLong',
};

interface Props {
  sessionId: string;
  locale: string;
  disabled: boolean;
  speechLang: string;
  /** `onSent` runs once the answer is saved; until then the draft is kept so a failed send can be retried. */
  onSend: (content: string, onSent: () => void) => void;
  /** Called when the microphone opens, so the interviewer's voice can be cut. */
  onListenStart: () => void;
  /** Called while the candidate types or dictates, with whether the microphone is open. */
  onActivity: (isListening: boolean) => void;
}

/**
 * Answer box: type and/or speak, then send. Speech becomes text either live in the browser or, when the admin
 * setting says so (or the browser cannot do it), from a recording transcribed on the server.
 */
export function Composer({ sessionId, locale, disabled, speechLang, onSend, onListenStart, onActivity }: Props) {
  const { t } = useTranslations('interview.room');
  const [draft, setDraft] = useState('');
  const [isEmptyRecording, setIsEmptyRecording] = useState(false);
  const mode = useAppSettingsQuery().data?.voiceInput ?? DEFAULT_VOICE_INPUT_MODE;
  const transcribe = useTranscribeAnswerMutation();
  const append = (text: string) => setDraft((current) => (current ? `${current} ${text}` : text));
  const speech = useSpeechRecognition({ lang: speechLang, onFinal: append });
  const recorder = useAudioRecorder({
    maxSeconds: VOICE_RECORDING_MAX_SECONDS,
    onDone: (audio) =>
      transcribe.mutate(
        { id: sessionId, audio, locale },
        {
          onSuccess: ({ text }) => {
            if (text) append(text);
            else setIsEmptyRecording(true);
          },
        }
      ),
  });

  // Brave has the recognition API without a speech service behind it, so "supported" is only known after a try.
  const isSpeechUsable = speech.isSupported && speech.error !== 'unavailable';
  const isRecordingMode = recorder.isSupported && (mode === 'gemini' || (mode === 'auto' && !isSpeechUsable));
  const hasSwitched = isRecordingMode && mode === 'auto' && speech.error === 'unavailable';
  const hasVoice = isRecordingMode || (mode !== 'gemini' && speech.isSupported);
  const isListening = isRecordingMode ? recorder.isRecording : speech.isListening;
  const isTranscribing = transcribe.isPending;

  // biome-ignore lint/correctness/useExhaustiveDependencies: report each change of the answer or the microphone
  useEffect(() => {
    onActivity(isListening);
  }, [draft, speech.interim, isListening]);

  const send = () => {
    const content = draft.trim();

    if (!content || disabled) return;

    speech.stop();
    recorder.stop();
    // Dictation can still deliver a last phrase while the answer is being sent: keep whatever was added since.
    onSend(content, () =>
      setDraft((current) =>
        current.trim().startsWith(content) ? current.trim().slice(content.length).trim() : current
      )
    );
  };

  const startMic = () => {
    onListenStart();
    setIsEmptyRecording(false);
    transcribe.reset();

    if (isRecordingMode) recorder.start();
    else speech.start();
  };

  const micError = isRecordingMode ? recorder.error : speech.error;
  const transcribeError = transcribe.isError
    ? t(TRANSCRIBE_ERRORS[getApiErrorCode(transcribe.error) ?? ''] ?? 'transcribeError')
    : null;
  const errorMessage =
    transcribeError ?? (micError ? t(MIC_ERRORS[micError]) : null) ?? (isEmptyRecording ? t('transcribeEmpty') : null);

  const recordingHint = hasSwitched ? t('voiceSwitched') : t('voiceRecordHint');
  const voiceHint = isRecordingMode ? recordingHint : t('voiceHint');
  const listeningLabel = isRecordingMode
    ? t('recording', {
        elapsed: formatClock(recorder.seconds),
        max: formatClock(VOICE_RECORDING_MAX_SECONDS),
      })
    : speech.interim || t('listening');

  return (
    <div className='space-y-2 border-t p-4'>
      {isListening || isTranscribing ? (
        <p className='text-primary flex items-center gap-3 text-sm' role='status'>
          {isTranscribing ? (
            <Loader className='size-4 animate-spin' aria-hidden />
          ) : (
            <AudioWave active className='h-5' />
          )}
          <span className='truncate'>{isTranscribing ? t('transcribing') : listeningLabel}</span>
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
      {hasVoice ? (
        <div className='flex flex-wrap items-center gap-2'>
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={startMic}
            disabled={disabled || isListening || isTranscribing}
          >
            <Mic className='size-4' />
            {t('startMic')}
          </Button>
          <Button
            type='button'
            size='sm'
            variant='destructive'
            onClick={isRecordingMode ? recorder.stop : speech.stop}
            disabled={!isListening}
          >
            <Square className='size-4' />
            {t('stopMic')}
          </Button>
        </div>
      ) : null}
      {errorMessage && !hasSwitched ? (
        <p className='text-destructive text-xs' role='alert'>
          {errorMessage}
        </p>
      ) : (
        <p className='text-muted-foreground text-xs'>{hasVoice ? voiceHint : t('voiceUnsupported')}</p>
      )}
    </div>
  );
}
