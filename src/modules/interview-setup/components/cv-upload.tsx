'use client';

import { getQuotaErrorCode, type TQuotaErrorCode } from '@/api/billing';
import { QuotaNotice } from '@/modules/pricing/components/quota-notice';
import { FileText, Loader, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';

import { type IResume, useParseResumeMutation } from '@/api/resume';
import { Button } from '@/components/ui/button';
import { CV_MAX_SIZE_BYTES, CV_MIME_TYPE } from '@/constants/const';
import { useTranslations } from '@/hooks';
import { cn } from '@/lib/utils';
import type { IApiError } from '@/types/type';

const MAX_SIZE_MB = CV_MAX_SIZE_BYTES / 1024 / 1024;
const KNOWN_ERRORS = [
  'invalid_type',
  'file_too_large',
  'empty_pdf',
  'unreadable_pdf',
  'upload_failed',
  'ai_unavailable',
] as const;

/** PDF picker (click or drop). The file goes to the BFF, which stores, parses and analyses it. */
export function CvUpload({ resume }: { resume: IResume | null | undefined }) {
  const { t, locale } = useTranslations('interview.setup');
  const { mutate: parse, isPending } = useParseResumeMutation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState<TQuotaErrorCode | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const upload = (file: File | undefined) => {
    if (!file || isPending) return;
    if (file.type !== CV_MIME_TYPE) return setError(t('errors.invalid_type'));
    if (file.size > CV_MAX_SIZE_BYTES) return setError(t('errors.file_too_large', { size: MAX_SIZE_MB }));

    setError(null);
    setQuotaError(null);
    parse(
      { file, locale },
      {
        onError: (cause: IApiError) => {
          const code = (cause.details as { code?: string } | undefined)?.code;
          const known = KNOWN_ERRORS.find((entry) => entry === code);
          const quota = getQuotaErrorCode(cause);

          if (quota) return setQuotaError(quota);

          setError(known ? t(`errors.${known}`, { size: MAX_SIZE_MB }) : t('errors.generic'));
        },
      }
    );
  };

  return (
    <div className='space-y-3'>
      <input
        ref={inputRef}
        type='file'
        accept={CV_MIME_TYPE}
        className='sr-only'
        aria-label={t('step1')}
        onChange={(event) => {
          upload(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {isPending ? (
        <div
          className='bg-primary/5 border-primary/30 flex items-center gap-3 rounded-xl border border-dashed p-6 text-sm'
          role='status'
        >
          <Loader className='text-primary size-5 shrink-0 animate-spin' />
          {t('analyzing')}
        </div>
      ) : null}
      {!isPending && resume ? (
        <div className='bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4'>
          <span className='flex min-w-0 items-center gap-2 text-sm font-medium'>
            <FileText className='text-primary size-5 shrink-0' aria-hidden />
            <span className='truncate'>{t('usingCv', { fileName: resume.fileName })}</span>
          </span>
          <Button variant='outline' size='sm' onClick={() => inputRef.current?.click()}>
            {t('replace')}
          </Button>
        </div>
      ) : null}
      {!isPending && !resume ? (
        <button
          type='button'
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            upload(event.dataTransfer.files?.[0]);
          }}
          className={cn(
            'hover:border-primary hover:bg-primary/5 flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed p-8 text-sm transition-colors',
            isDragging && 'border-primary bg-primary/5'
          )}
        >
          <UploadCloud className='text-primary size-8' aria-hidden />
          <span className='font-medium'>{t('dropzone')}</span>
          <span className='text-muted-foreground text-xs'>{t('step1Hint', { size: MAX_SIZE_MB })}</span>
        </button>
      ) : null}
      {quotaError ? <QuotaNotice code={quotaError} kind='CV' /> : null}
      {error ? (
        <p role='alert' className='text-destructive text-sm'>
          {error}
        </p>
      ) : null}
    </div>
  );
}
