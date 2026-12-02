'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { History, Loader, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import {
  type IInterviewSummary,
  useDeleteInterviewMutation,
  useInterviewStatsQuery,
  useInterviewsQuery,
} from '@/api/interview';
import { DataTable, PageHeader } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link, useRouter } from '@/i18n/navigation';
import { InterviewFiltersBar } from './components/interview-filters';
import { ScoreChart } from './components/score-chart';
import { ScorePill } from './components/score-pill';
import { useInterviewListState } from './use-interview-list-state';

/** The signed-in user's whole interview history: progress chart, filters, table and per-row delete. */
export default function HistoryPage() {
  const { t, locale } = useTranslations('interview');
  const { t: tCommon } = useTranslations('common');
  const router = useRouter();
  const { filters, setFilters, setPagination, params } = useInterviewListState();
  const { data, isError } = useInterviewsQuery(params);
  const { data: stats } = useInterviewStatsQuery();
  const remove = useDeleteInterviewMutation();
  const [toDelete, setToDelete] = useState<IInterviewSummary | null>(null);

  const columns = useMemo<ColumnDef<IInterviewSummary>[]>(() => {
    const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

    return [
      {
        accessorKey: 'targetRole',
        header: t('history.columns.interview'),
        cell: ({ row: { original } }) => (
          <Link
            href={buildRoute(ROUTES.INTERVIEW_SESSION, { sessionId: original.id })}
            onClick={(event) => event.stopPropagation()}
            className='block max-w-xs font-medium whitespace-normal hover:underline'
          >
            {original.questionTitle ? t('history.practiceOf', { title: original.questionTitle }) : original.targetRole}
          </Link>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: t('history.columns.date'),
        cell: ({ row }) => dateFormat.format(new Date(row.original.createdAt)),
      },
      {
        accessorKey: 'mode',
        header: t('history.columns.mode'),
        cell: ({ row }) => <Badge variant='secondary'>{t(`mode.${row.original.mode}`)}</Badge>,
      },
      {
        accessorKey: 'status',
        header: t('history.columns.status'),
        cell: ({ row }) => <Badge variant='outline'>{t(`status.${row.original.status}`)}</Badge>,
      },
      {
        accessorKey: 'overallScore',
        header: t('history.columns.score'),
        cell: ({ row }) => <ScorePill score={row.original.overallScore} />,
      },
      { accessorKey: 'hintsUsed', header: t('history.columns.hints') },
      {
        id: 'actions',
        header: tCommon('actions'),
        cell: ({ row }) => (
          <Button
            variant='ghost'
            size='icon'
            className='text-destructive hover:text-destructive'
            onClick={(event) => {
              event.stopPropagation();
              setToDelete(row.original);
            }}
            aria-label={tCommon('delete')}
            title={tCommon('delete')}
          >
            <Trash2 className='size-4' />
          </Button>
        ),
      },
    ];
  }, [t, tCommon, locale]);

  const confirmDelete = () => {
    if (!toDelete) return;

    remove.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success(t('history.deleted'));
        setToDelete(null);
      },
      onError: () => toast.error(t('history.deleteFailed')),
    });
  };

  return (
    <>
      <PageHeader icon={History} title={t('history.title')} description={t('history.subtitle')}>
        <Button asChild>
          <Link href={ROUTES.INTERVIEW_SETUP}>
            <Plus className='size-4' />
            {t('room.newInterview')}
          </Link>
        </Button>
      </PageHeader>

      <ScoreChart trend={stats?.trend ?? []} />

      <InterviewFiltersBar value={filters} onChange={setFilters} />
      {isError ? <p className='text-destructive text-sm'>{t('history.loadError')}</p> : null}
      <p className='text-muted-foreground text-sm' aria-live='polite'>
        {data ? t('history.total', { count: data.meta.total }) : null}
      </p>
      <DataTable
        onRowClick={({ id }) => router.push(buildRoute(ROUTES.INTERVIEW_SESSION, { sessionId: id }))}
        columns={columns}
        data={data?.items ?? []}
        listMeta={data?.meta}
        onPaginationChange={setPagination}
      />

      <Dialog open={Boolean(toDelete)} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('history.deleteTitle')}</DialogTitle>
            <DialogDescription>{t('history.deleteDescription')}</DialogDescription>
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
