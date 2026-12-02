'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { Archive, CheckCircle2, Eye, Loader, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import {
  getAdminQuestionRequest,
  type IQuestion,
  type IQuestionListItem,
  useAdminQuestionsQuery,
  useDeleteQuestionMutation,
  useRunIngestionMutation,
  useUpdateQuestionMutation,
} from '@/api/questions';
import { DataTable } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslations } from '@/hooks';
import { useQuestionListState } from '@/hooks/use-question-list-state';
import { CategoryBadge, DifficultyBadge, StatusBadge } from '@/modules/questions/components/question-badges';
import { QuestionDetailSheet } from '@/modules/questions/components/question-detail-sheet';
import { QuestionFiltersBar } from '@/modules/questions/components/question-filters';
import { QuestionFormDialog } from './components/question-form-dialog';

export default function AdminQuestionsPage() {
  const { t } = useTranslations('admin');
  const { t: tQuestions } = useTranslations('questions');
  const { t: tCommon } = useTranslations('common');
  const { filters, setFilters, setPagination, params } = useQuestionListState();
  const { data, isError } = useAdminQuestionsQuery(params);
  const update = useUpdateQuestionMutation();
  const remove = useDeleteQuestionMutation();
  const ingestion = useRunIngestionMutation();
  const [form, setForm] = useState<{ open: boolean; question: IQuestion | null }>({ open: false, question: null });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<IQuestionListItem | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);

  const columns = useMemo<ColumnDef<IQuestionListItem>[]>(() => {
    const edit = async (id: string) => {
      setLoadingEditId(id);

      try {
        setForm({ open: true, question: await getAdminQuestionRequest(id) });
      } catch {
        toast.error(t('actionFailed'));
      } finally {
        setLoadingEditId(null);
      }
    };

    const toggle = ({ id, status }: IQuestionListItem) =>
      update.mutate(
        { id, body: { status: status === 'APPROVED' ? 'ARCHIVED' : 'APPROVED' } },
        { onSuccess: () => toast.success(t('statusChanged')), onError: () => toast.error(t('actionFailed')) }
      );

    return [
      {
        accessorKey: 'title',
        header: tQuestions('columns.title'),
        cell: ({ row }) => <span className='block max-w-md font-medium whitespace-normal'>{row.original.title}</span>,
      },
      {
        accessorKey: 'category',
        header: tQuestions('columns.category'),
        cell: ({ row }) => <CategoryBadge category={row.original.category} />,
      },
      {
        accessorKey: 'difficulty',
        header: tQuestions('columns.difficulty'),
        cell: ({ row }) => <DifficultyBadge difficulty={row.original.difficulty} />,
      },
      {
        accessorKey: 'status',
        header: tQuestions('columns.status'),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: tCommon('actions'),
        cell: ({ row }) => {
          const question = row.original;
          const isApproved = question.status === 'APPROVED';

          return (
            <div className='flex items-center gap-1'>
              <Button variant='outline' size='sm' onClick={() => toggle(question)} disabled={update.isPending}>
                {isApproved ? <Archive className='size-4' /> : <CheckCircle2 className='size-4' />}
                {isApproved ? t('archive') : t('approve')}
              </Button>
              <Button
                variant='ghost'
                size='icon'
                onClick={() => setPreviewId(question.id)}
                aria-label={t('preview')}
                title={t('preview')}
              >
                <Eye className='size-4' />
              </Button>
              <Button
                variant='ghost'
                size='icon'
                onClick={() => edit(question.id)}
                disabled={loadingEditId === question.id}
                aria-label={tCommon('edit')}
                title={tCommon('edit')}
              >
                {loadingEditId === question.id ? (
                  <Loader className='size-4 animate-spin' />
                ) : (
                  <Pencil className='size-4' />
                )}
              </Button>
              <Button
                variant='ghost'
                size='icon'
                className='text-destructive hover:text-destructive'
                onClick={() => setToDelete(question)}
                aria-label={tCommon('delete')}
                title={tCommon('delete')}
              >
                <Trash2 className='size-4' />
              </Button>
            </div>
          );
        },
      },
    ];
  }, [t, tQuestions, tCommon, update, loadingEditId]);

  const runIngestion = () =>
    ingestion.mutate(undefined, {
      onSuccess: (result) => toast.success(t('ingestionDone', { ...result })),
      onError: () => toast.error(t('ingestionFailed')),
    });

  const confirmDelete = () => {
    if (!toDelete) return;

    remove.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success(t('deleted'));
        setToDelete(null);
      },
      onError: () => toast.error(t('actionFailed')),
    });
  };

  return (
    <>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div className='space-y-1'>
          <h1 className='text-2xl font-bold'>{t('title')}</h1>
          <p className='text-muted-foreground text-sm'>{t('subtitle')}</p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button variant='outline' onClick={runIngestion} disabled={ingestion.isPending}>
            <RefreshCw className={ingestion.isPending ? 'size-4 animate-spin' : 'size-4'} />
            {ingestion.isPending ? t('ingesting') : t('runIngestion')}
          </Button>
          <Button onClick={() => setForm({ open: true, question: null })}>
            <Plus className='size-4' />
            {t('create')}
          </Button>
        </div>
      </div>

      <QuestionFiltersBar value={filters} onChange={setFilters} withStatus />
      {isError ? <p className='text-destructive text-sm'>{tQuestions('loadError')}</p> : null}
      <p className='text-muted-foreground text-sm' aria-live='polite'>
        {data ? tQuestions('total', { count: data.meta.total }) : null}
      </p>
      <DataTable columns={columns} data={data?.items ?? []} listMeta={data?.meta} onPaginationChange={setPagination} />

      <QuestionFormDialog
        open={form.open}
        question={form.question}
        onClose={() => setForm((current) => ({ ...current, open: false }))}
      />
      <QuestionDetailSheet questionId={previewId} onClose={() => setPreviewId(null)} admin />

      <Dialog open={Boolean(toDelete)} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('deleteTitle')}</DialogTitle>
            <DialogDescription>{t('deleteDescription', { title: toDelete?.title ?? '' })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => setToDelete(null)} disabled={remove.isPending}>
              {tCommon('cancel')}
            </Button>
            <Button variant='destructive' onClick={confirmDelete} disabled={remove.isPending}>
              {remove.isPending ? <Loader className='size-4 animate-spin' /> : <Trash2 className='size-4' />}
              {tCommon('delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
