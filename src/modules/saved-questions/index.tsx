'use client';

import { Bookmark, ChevronLeft, ChevronRight, Loader, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  type ISavedQuestion,
  SAVED_STATUSES,
  type SavedStatus,
  useDeleteSavedQuestionMutation,
  useSavedQuestionsQuery,
} from '@/api/saved';
import { PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';
import { QuestionDetailSheet } from '@/modules/questions/components/question-detail-sheet';
import { SavedCard } from './components/saved-card';

const PAGE_SIZE = 10;
const FILTERS = ['ALL', ...SAVED_STATUSES] as const;

/** The user's saved questions: filter by study status, review answer / hint / outline, take notes, practise again. */
export default function SavedQuestionsPage() {
  const { t } = useTranslations('saved');
  const { t: tCommon } = useTranslations('common');
  const [status, setStatus] = useState<SavedStatus | undefined>();
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useSavedQuestionsQuery({ page, pageSize: PAGE_SIZE, status });
  const remove = useDeleteSavedQuestionMutation();
  const [toRemove, setToRemove] = useState<ISavedQuestion | null>(null);
  const [openQuestionId, setOpenQuestionId] = useState<string | null>(null);
  const totalPages = data?.meta.total_pages ?? 1;

  const confirmRemove = () => {
    if (!toRemove) return;

    remove.mutate(toRemove.id, {
      onSuccess: () => {
        toast.success(t('removed'));
        setToRemove(null);
        // Removing the only item of the last page leaves that page empty.
        if (data?.items.length === 1 && page > 1) setPage(page - 1);
      },
      onError: () => toast.error(t('removeFailed')),
    });
  };

  return (
    <>
      <PageHeader icon={Bookmark} title={t('title')} description={t('subtitle')} />

      <div className='flex flex-wrap items-center gap-2' role='group' aria-label={t('filterLabel')}>
        {FILTERS.map((filter) => {
          const isActive = filter === 'ALL' ? !status : status === filter;

          return (
            <Button
              key={filter}
              size='sm'
              variant={isActive ? 'default' : 'outline'}
              aria-pressed={isActive}
              onClick={() => {
                setStatus(filter === 'ALL' ? undefined : filter);
                setPage(1);
              }}
            >
              {filter === 'ALL' ? t('filterAll') : t(`status.${filter}`)}
            </Button>
          );
        })}
        <p className='text-muted-foreground ml-auto text-sm' aria-live='polite'>
          {data ? t('total', { count: data.meta.total }) : null}
        </p>
      </div>

      {isLoading ? <Loader className='text-muted-foreground mx-auto size-6 animate-spin' /> : null}
      {isError ? <p className='text-destructive text-sm'>{t('loadError')}</p> : null}
      {data?.items.length ? (
        <ul className='space-y-3'>
          {data.items.map((item) => (
            <SavedCard key={item.id} item={item} onOpenQuestion={setOpenQuestionId} onRemove={setToRemove} />
          ))}
        </ul>
      ) : null}
      {data && !data.items.length ? (
        <div className='surface space-y-3 p-8 text-center'>
          <p className='text-muted-foreground text-sm'>{t(status ? 'emptyFiltered' : 'empty')}</p>
          {status ? null : (
            <div className='flex flex-wrap justify-center gap-2'>
              <Button asChild variant='outline'>
                <Link href={ROUTES.QUESTION_BANK}>{t('browseBank')}</Link>
              </Button>
              <Button asChild>
                <Link href={ROUTES.INTERVIEW_SETUP}>{t('startInterview')}</Link>
              </Button>
            </div>
          )}
        </div>
      ) : null}

      {totalPages > 1 ? (
        <nav className='flex items-center justify-end gap-3' aria-label={t('pagination')}>
          <Button
            size='icon'
            variant='outline'
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            aria-label={t('previousPage')}
          >
            <ChevronLeft className='size-4' />
          </Button>
          <span className='text-sm tabular-nums'>
            {page} / {totalPages}
          </span>
          <Button
            size='icon'
            variant='outline'
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            aria-label={t('nextPage')}
          >
            <ChevronRight className='size-4' />
          </Button>
        </nav>
      ) : null}

      <QuestionDetailSheet questionId={openQuestionId} onClose={() => setOpenQuestionId(null)} />

      <Dialog open={Boolean(toRemove)} onOpenChange={(open) => !open && setToRemove(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('removeTitle')}</DialogTitle>
            <DialogDescription>{t('removeDescription')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => setToRemove(null)} disabled={remove.isPending}>
              {tCommon('cancel')}
            </Button>
            <Button variant='destructive' onClick={confirmRemove} disabled={remove.isPending}>
              {remove.isPending ? <Loader className='size-4 animate-spin' /> : <Trash2 className='size-4' />}
              {t('remove')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
