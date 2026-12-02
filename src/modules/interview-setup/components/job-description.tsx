'use client';

import { FileUp, Loader, Sparkles, X } from 'lucide-react';
import { useRef, useState } from 'react';

import { type IJobMatch, JD_MAX_CHARACTERS, JD_MIN_CHARACTERS, useMatchJobDescriptionMutation } from '@/api/interview';
import { getApiErrorCode } from '@/api/billing';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CV_MAX_SIZE_BYTES, CV_MIME_TYPE } from '@/constants/const';
import { useTranslations } from '@/hooks';
import { JobMatchCard } from './job-match-card';

const MAX_SIZE_MB = CV_MAX_SIZE_BYTES / (1024 * 1024);
const KNOWN_ERRORS = [
  'invalid_type',
  'file_too_large',
  'empty_pdf',
  'unreadable_pdf',
  'jd_too_short',
  'jd_rate_limit',
  'ai_unavailable',
] as const;

export interface IJobDescriptionValue {
  text: string;
  /** The match of exactly this text; cleared as soon as the text is edited. */
  match: IJobMatch | null;
  /** The CV the match was computed against. */
  resumeId?: string;
}

interface Props {
  value: IJobDescriptionValue;
  onChange: (value: IJobDescriptionValue) => void;
  resumeId: string | undefined;
  /** A paste or PDF is being read: the interview must not start with the previous text. */
  onBusyChange: (isBusy: boolean) => void;
}

/**
 * Optional job description for this interview: paste it or upload a PDF. Matching it against the CV is a separate,
 * optional step; the interview uses the text either way.
 */
export function JobDescription({ value, onChange, resumeId, onBusyChange }: Props) {
  const { t, locale } = useTranslations('interview.jd');
  const { mutate: match, isPending } = useMatchJobDescriptionMutation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const length = value.text.trim().length;

  const run = (input: { text?: string; file?: File }) => {
    setError(null);
    onBusyChange(true);
    match(
      { ...input, resumeId, locale },
      {
        onSuccess: (result) => onChange({ ...result, resumeId }),
        onSettled: () => onBusyChange(false),
        onError: (cause) => {
          const known = KNOWN_ERRORS.find((entry) => entry === getApiErrorCode(cause));

          setError(t(`errors.${known ?? 'generic'}`, { size: MAX_SIZE_MB, min: JD_MIN_CHARACTERS }));
        },
      }
    );
  };

  const getStatus = () => {
    if (isPending) return t('analysing');

    return length > 0 && length < JD_MIN_CHARACTERS ? t('tooShort', { min: JD_MIN_CHARACTERS }) : t('hint');
  };
  const status = getStatus();

  const upload = (file: File | undefined) => {
    if (!file || isPending) return;
    if (file.type !== CV_MIME_TYPE) return setError(t('errors.invalid_type'));
    if (file.size > CV_MAX_SIZE_BYTES) return setError(t('errors.file_too_large', { size: MAX_SIZE_MB }));

    run({ file });
  };

  return (
    <div className='space-y-3'>
      <Textarea
        value={value.text}
        onChange={(event) => onChange({ text: event.target.value, match: null })}
        placeholder={t('placeholder')}
        aria-label={t('title')}
        maxLength={JD_MAX_CHARACTERS}
        disabled={isPending}
        className='max-h-72 min-h-32'
      />
      <input
        ref={inputRef}
        type='file'
        accept={CV_MIME_TYPE}
        className='sr-only'
        aria-label={t('upload')}
        onChange={(event) => {
          upload(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <div className='flex flex-wrap items-center gap-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={isPending || length < JD_MIN_CHARACTERS || Boolean(value.match)}
          onClick={() => run({ text: value.text })}
        >
          {isPending ? <Loader className='animate-spin' aria-hidden /> : <Sparkles aria-hidden />}
          {t(resumeId ? 'match' : 'analyse')}
        </Button>
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={isPending}
          onClick={() => inputRef.current?.click()}
        >
          <FileUp aria-hidden />
          {t('upload')}
        </Button>
        {value.text ? (
          <Button
            type='button'
            variant='ghost'
            size='sm'
            disabled={isPending}
            onClick={() => {
              setError(null);
              onChange({ text: '', match: null });
            }}
          >
            <X aria-hidden />
            {t('clear')}
          </Button>
        ) : null}
      </div>
      <p className='text-muted-foreground text-xs' aria-live='polite'>
        {status}
      </p>
      {error ? (
        <p role='alert' className='text-destructive text-sm'>
          {error}
        </p>
      ) : null}
      {value.match ? <JobMatchCard match={value.match} /> : null}
    </div>
  );
}
