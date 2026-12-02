'use client';

import { BookOpen } from 'lucide-react';
import { useCallback, useState } from 'react';

import { useQuestionsQuery } from '@/api/questions';
import { DataTable, PageHeader } from '@/components/common';
import { useTranslations } from '@/hooks';
import { useQuestionListState } from '@/hooks/use-question-list-state';
import { QuestionDetailSheet } from './components/question-detail-sheet';
import { QuestionFiltersBar } from './components/question-filters';
import { useQuestionColumns } from './use-columns';

export default function QuestionsPage() {
  const { t } = useTranslations('questions');
  const { filters, setFilters, setPagination, params } = useQuestionListState();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isError } = useQuestionsQuery(params);
  const columns = useQuestionColumns(useCallback((id: string) => setOpenId(id), []));

  return (
    <>
      <PageHeader icon={BookOpen} title={t('title')} description={t('subtitle')} />
      <QuestionFiltersBar value={filters} onChange={setFilters} />
      {isError ? <p className='text-destructive text-sm'>{t('loadError')}</p> : null}
      <p className='text-muted-foreground text-sm' aria-live='polite'>
        {data ? t('total', { count: data.meta.total }) : null}
      </p>
      <DataTable
        onRowClick={(question) => setOpenId(question.id)}
        columns={columns}
        data={data?.items ?? []}
        listMeta={data?.meta}
        onPaginationChange={setPagination}
      />
      <QuestionDetailSheet questionId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
