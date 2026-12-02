'use client';

import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  ListChecks,
  Loader,
  Mic,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  type ISavedQuestion,
  SAVED_NOTE_MAX,
  useSavedOutlineMutation,
  useUpdateSavedQuestionMutation,
} from '@/api/saved';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { CategoryBadge, DifficultyBadge } from '@/modules/questions/components/question-badges';

interface Props {
  item: ISavedQuestion;
  onOpenQuestion: (questionId: string) => void;
  onRemove: (item: ISavedQuestion) => void;
}

function Points({ icon: Icon, title, points }: { icon: typeof Lightbulb; title: string; points: string[] }) {
  return (
    <section className='space-y-1.5'>
      <h4 className='flex items-center gap-1.5 text-sm font-semibold'>
        <Icon className='size-4' aria-hidden />
        {title}
      </h4>
      <ul className='text-muted-foreground list-disc space-y-1 pl-5 text-sm'>
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </section>
  );
}

/** One saved question: the prompt, study status, and (expanded) the user's answer, hint, outline and private note. */
export function SavedCard({ item, onOpenQuestion, onRemove }: Props) {
  const { t, locale } = useTranslations('saved');
  const [isOpen, setIsOpen] = useState(false);
  const [note, setNote] = useState(item.note);
  const update = useUpdateSavedQuestionMutation();
  const outline = useSavedOutlineMutation();
  const isMastered = item.status === 'MASTERED';
  const isInterview = item.source === 'INTERVIEW';
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(item.createdAt));

  const toggleStatus = () =>
    update.mutate(
      { id: item.id, status: isMastered ? 'REVIEW' : 'MASTERED' },
      { onError: () => toast.error(t('updateFailed')) }
    );

  const saveNote = () =>
    update.mutate(
      { id: item.id, note },
      { onSuccess: () => toast.success(t('noteSaved')), onError: () => toast.error(t('updateFailed')) }
    );

  return (
    <li className='surface space-y-3 p-4 md:p-5'>
      <div className='flex flex-wrap items-center gap-2'>
        <Badge variant='secondary'>
          {isInterview ? <Mic className='size-3' aria-hidden /> : <BookOpen className='size-3' aria-hidden />}
          {t(`source.${item.source}`)}
        </Badge>
        {item.question ? (
          <>
            <CategoryBadge category={item.question.category} />
            <DifficultyBadge difficulty={item.question.difficulty} />
          </>
        ) : null}
        <Badge
          variant='outline'
          className={cn(isMastered && 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300')}
        >
          {t(`status.${item.status}`)}
        </Badge>
        <span className='text-muted-foreground ml-auto text-xs'>{t('savedOn', { date })}</span>
      </div>

      <p className={cn('text-sm leading-relaxed font-medium whitespace-pre-wrap', !isOpen && 'line-clamp-3')}>
        {item.prompt}
      </p>

      {isOpen ? (
        <div className='space-y-4 border-t pt-4'>
          {isInterview ? (
            <section className='space-y-1.5'>
              <h4 className='text-sm font-semibold'>{t('yourAnswer')}</h4>
              <p className='text-muted-foreground text-sm whitespace-pre-wrap'>{item.answer ?? t('noAnswer')}</p>
            </section>
          ) : null}
          {item.hint.length ? <Points icon={Lightbulb} title={t('hintUsed')} points={item.hint} /> : null}
          {item.outline.length ? <Points icon={ListChecks} title={t('outline.title')} points={item.outline} /> : null}
          {isInterview && !item.outline.length ? (
            <section className='space-y-2 rounded-lg border border-dashed p-3'>
              <h4 className='flex items-center gap-1.5 text-sm font-semibold'>
                <ListChecks className='size-4' aria-hidden />
                {t('outline.title')}
              </h4>
              <p className='text-muted-foreground text-sm'>
                {t(item.canOutline ? 'outline.missing' : 'outline.locked')}
              </p>
              {item.canOutline ? (
                <Button
                  size='sm'
                  variant='outline'
                  disabled={outline.isPending}
                  onClick={() =>
                    outline.mutate({ id: item.id, locale }, { onError: () => toast.error(t('outline.failed')) })
                  }
                >
                  {outline.isPending ? <Loader className='size-4 animate-spin' /> : <ListChecks className='size-4' />}
                  {t(outline.isPending ? 'outline.loading' : 'outline.generate')}
                </Button>
              ) : null}
            </section>
          ) : null}
          {item.question ? (
            <Button size='sm' variant='outline' onClick={() => onOpenQuestion(item.question?.id as string)}>
              <BookOpen className='size-4' />
              {t('openQuestion')}
            </Button>
          ) : null}
          <section className='space-y-2'>
            <label htmlFor={`note-${item.id}`} className='text-sm font-semibold'>
              {t('note.label')}
            </label>
            <Textarea
              id={`note-${item.id}`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('note.placeholder')}
              maxLength={SAVED_NOTE_MAX}
              rows={3}
            />
            <Button size='sm' onClick={saveNote} disabled={update.isPending || note.trim() === item.note}>
              {t('note.save')}
            </Button>
          </section>
        </div>
      ) : null}

      <div className='flex flex-wrap items-center gap-2'>
        <Button size='sm' variant='ghost' onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen}>
          <ChevronDown className={cn('size-4 transition-transform', isOpen && 'rotate-180')} />
          {t(isOpen ? 'collapse' : 'expand')}
        </Button>
        <Button size='sm' variant='outline' onClick={toggleStatus} disabled={update.isPending}>
          {isMastered ? <RotateCcw className='size-4' /> : <CheckCircle2 className='size-4' />}
          {t(isMastered ? 'markReview' : 'markMastered')}
        </Button>
        <Button size='sm' asChild>
          <Link href={{ pathname: ROUTES.INTERVIEW_SETUP, query: { savedId: item.id } }}>
            <Mic className='size-4' />
            {t('practiceAgain')}
          </Link>
        </Button>
        {item.sessionId ? (
          <Button size='sm' variant='ghost' asChild>
            <Link href={buildRoute(ROUTES.INTERVIEW_SESSION, { sessionId: item.sessionId })}>{t('openInterview')}</Link>
          </Button>
        ) : null}
        <Button
          size='icon'
          variant='ghost'
          className='text-destructive hover:text-destructive ml-auto'
          onClick={() => onRemove(item)}
          aria-label={t('remove')}
          title={t('remove')}
        >
          <Trash2 className='size-4' />
        </Button>
      </div>
    </li>
  );
}
