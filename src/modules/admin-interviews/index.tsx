'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { Users } from 'lucide-react';
import { useMemo } from 'react';

import { type IAdminInterviewSummary, useAdminInterviewsQuery } from '@/api/interview';
import { DataTable, PageHeader } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link, useRouter } from '@/i18n/navigation';
import { InterviewFiltersBar } from '@/modules/history/components/interview-filters';
import { ScorePill } from '@/modules/history/components/score-pill';
import { useInterviewListState } from '@/modules/history/use-interview-list-state';

/** Admin table of every user's interviews. A row opens the read-only transcript and feedback. */
export default function AdminInterviewsPage() {
  const { t, locale } = useTranslations('interview');
  const { t: tAdmin } = useTranslations('admin.interviews');
  const router = useRouter();
  const { filters, setFilters, setPagination, params } = useInterviewListState();
  const { data, isError } = useAdminInterviewsQuery(params);

  const columns = useMemo<ColumnDef<IAdminInterviewSummary>[]>(() => {
    const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

    return [
      {
        id: 'candidate',
        header: tAdmin('candidate'),
        cell: ({ row: { original } }) => (
          <div className='max-w-56'>
            <p className='truncate font-medium'>{original.user.fullName ?? original.user.email}</p>
            {original.user.fullName ? (
              <p className='text-muted-foreground truncate text-xs'>{original.user.email}</p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'targetRole',
        header: t('history.columns.interview'),
        cell: ({ row: { original } }) => (
          <Link
            href={buildRoute(ROUTES.ADMIN_INTERVIEW, { sessionId: original.id })}
            onClick={(event) => event.stopPropagation()}
            className='block max-w-xs whitespace-normal hover:underline'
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
    ];
  }, [t, tAdmin, locale]);

  return (
    <>
      <PageHeader icon={Users} title={tAdmin('title')} description={tAdmin('subtitle')} />
      <InterviewFiltersBar value={filters} onChange={setFilters} withSearch />
      {isError ? <p className='text-destructive text-sm'>{t('history.loadError')}</p> : null}
      <p className='text-muted-foreground text-sm' aria-live='polite'>
        {data ? t('history.total', { count: data.meta.total }) : null}
      </p>
      <DataTable
        onRowClick={({ id }) => router.push(buildRoute(ROUTES.ADMIN_INTERVIEW, { sessionId: id }))}
        columns={columns}
        data={data?.items ?? []}
        listMeta={data?.meta}
        onPaginationChange={setPagination}
      />
    </>
  );
}
