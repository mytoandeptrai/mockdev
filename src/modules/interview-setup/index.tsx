'use client';

import { Loader, Mic, Target } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useIsMutating } from '@tanstack/react-query';
import { useState } from 'react';

import { INTERVIEW_MODES, type InterviewMode, JD_MIN_CHARACTERS, useCreateInterviewMutation } from '@/api/interview';
import { useSavedQuestionQuery } from '@/api/saved';
import { DIFFICULTIES, type Difficulty, useQuestionQuery } from '@/api/questions';
import { PARSE_RESUME_MUTATION_KEY, useLatestResumeQuery } from '@/api/resume';
import { PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { useRouter } from '@/i18n/navigation';
import { getQuotaErrorCode, type TQuotaErrorCode } from '@/api/billing';
import { cn } from '@/lib/utils';
import { QuotaNotice } from '@/modules/pricing/components/quota-notice';
import { CvUpload } from './components/cv-upload';
import { type IJobDescriptionValue, JobDescription } from './components/job-description';
import { ResumeAnalysis } from './components/resume-analysis';
import { StepCard } from './components/step-card';

export default function InterviewSetupPage() {
  const { t } = useTranslations('interview');
  const { t: tQuestions } = useTranslations('questions.difficulty');
  const router = useRouter();
  const searchParams = useSearchParams();
  const questionId = searchParams.get('questionId');
  const { data: question } = useQuestionQuery(questionId);
  // "Practice again" from the saved questions.
  const savedId = searchParams.get('savedId');
  const { data: savedQuestion } = useSavedQuestionQuery(savedId);
  // Starting before the practised question is loaded would create a general interview instead.
  const isLoadingPractice = Boolean((savedId && !savedQuestion) || (questionId && !question));
  const practiceTitle = savedQuestion?.prompt ?? question?.title;
  const { data: resume } = useLatestResumeQuery();
  const { mutate: createInterview, isPending } = useCreateInterviewMutation();
  // Starting while a CV is still being analysed would attach the previous CV (or none).
  const isAnalyzingCv = useIsMutating({ mutationKey: PARSE_RESUME_MUTATION_KEY }) > 0;
  const [targetRole, setTargetRole] = useState('');
  const [targetLevel, setTargetLevel] = useState<Difficulty>('MID');
  const [mode, setMode] = useState<InterviewMode>('QUICK_15');
  const [storedJob, setJob] = useState<IJobDescriptionValue>({ text: '', match: null });
  const [isJobBusy, setIsJobBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState<TQuotaErrorCode | null>(null);

  // A match made against another CV says nothing about the one in use now.
  const job = storedJob.match && storedJob.resumeId !== resume?.id ? { ...storedJob, match: null } : storedJob;

  const start = () => {
    if (targetRole.trim().length < 2) return setError(t('setup.errors.roleRequired'));

    const jobDescription = job.text.trim();

    // A few stray characters are not a job description: say so instead of silently ignoring them.
    if (jobDescription && jobDescription.length < JD_MIN_CHARACTERS) {
      return setError(t('jd.tooShort', { min: JD_MIN_CHARACTERS }));
    }

    setError(null);
    setQuotaError(null);
    createInterview(
      {
        mode,
        targetRole: targetRole.trim(),
        targetLevel,
        resumeId: resume?.id,
        questionId: question?.id,
        savedQuestionId: savedQuestion?.id,
        jobDescription: jobDescription || undefined,
        jobMatch: jobDescription ? job.match : undefined,
      },
      {
        onSuccess: (session) => router.push(buildRoute(ROUTES.INTERVIEW_SESSION, { sessionId: session.id })),
        onError: (cause) => {
          const quota = getQuotaErrorCode(cause);

          setQuotaError(quota);
          if (!quota) setError(t('setup.errors.start'));
        },
      }
    );
  };

  return (
    <>
      <PageHeader icon={Mic} title={t('setup.title')} description={t('setup.subtitle')} />

      {practiceTitle ? (
        <div className='border-primary/30 bg-primary/5 flex items-start gap-3 rounded-xl border p-4'>
          <Target className='text-primary mt-0.5 size-5 shrink-0' aria-hidden />
          <div className='text-sm'>
            <p className='text-muted-foreground'>{t('setup.practiceBanner')}</p>
            <p className='line-clamp-4 font-semibold whitespace-pre-wrap'>{practiceTitle}</p>
            <p className='text-muted-foreground mt-1'>{t('setup.practiceHint')}</p>
          </div>
        </div>
      ) : null}

      <StepCard step={1} title={t('setup.step1')}>
        <CvUpload resume={resume} />
      </StepCard>

      <StepCard step={2} title={t('setup.step2')}>
        {resume?.parsedData ? (
          <ResumeAnalysis analysis={resume.parsedData} />
        ) : (
          <p className='text-muted-foreground text-sm'>{t('setup.step2Empty')}</p>
        )}
      </StepCard>

      <StepCard step={3} title={t('jd.title')} hint={t('jd.subtitle')}>
        <JobDescription value={job} onChange={setJob} resumeId={resume?.id} onBusyChange={setIsJobBusy} />
      </StepCard>

      <StepCard step={4} title={t('setup.step3')}>
        <div className='grid gap-5 md:grid-cols-2'>
          <div className='grid gap-2'>
            <Label htmlFor='target-role'>{t('setup.targetRole')}</Label>
            <Input
              id='target-role'
              value={targetRole}
              onChange={(event) => setTargetRole(event.target.value)}
              placeholder={t('setup.targetRolePlaceholder')}
              maxLength={80}
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='target-level'>{t('setup.targetLevel')}</Label>
            <Select value={targetLevel} onValueChange={(value) => setTargetLevel(value as Difficulty)}>
              <SelectTrigger id='target-level' className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DIFFICULTIES.map((level) => (
                  <SelectItem key={level} value={level}>
                    {tQuestions(level)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <fieldset className='grid gap-2 md:col-span-2'>
            <legend className='mb-2 text-sm font-medium'>{t('setup.modeLabel')}</legend>
            <div className='grid gap-3 sm:grid-cols-2'>
              {INTERVIEW_MODES.map((option) => (
                <button
                  key={option}
                  type='button'
                  aria-pressed={mode === option}
                  onClick={() => setMode(option)}
                  className={cn(
                    'rounded-xl border-2 p-4 text-left transition-all',
                    mode === option
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'hover:border-primary/40 hover:bg-muted/50'
                  )}
                >
                  <p className='font-semibold'>{t(`mode.${option}`)}</p>
                  <p className='text-muted-foreground mt-1 text-sm'>{t(`modeHint.${option}`)}</p>
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        {quotaError ? (
          <div className='mt-4'>
            <QuotaNotice code={quotaError} kind='INTERVIEW' />
          </div>
        ) : null}
        {error ? (
          <p role='alert' className='text-destructive mt-4 text-sm'>
            {error}
          </p>
        ) : null}
        <Button
          size='lg'
          className='mt-6 w-full sm:w-auto'
          onClick={start}
          disabled={isPending || isAnalyzingCv || isLoadingPractice || isJobBusy}
        >
          {isPending ? <Loader className='size-4 animate-spin' /> : <Mic className='size-4' />}
          {isPending ? t('setup.starting') : t('setup.start')}
        </Button>
      </StepCard>
    </>
  );
}
