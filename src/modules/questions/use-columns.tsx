'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';

import type { IQuestionListItem } from '@/api/questions';
import { useTranslations } from '@/hooks';
import { CategoryBadge, DifficultyBadge } from './components/question-badges';

export const useQuestionColumns = (onOpen: (id: string) => void): ColumnDef<IQuestionListItem>[] => {
  const { t } = useTranslations('questions.columns');

  return useMemo(
    () => [
      {
        accessorKey: 'title',
        header: t('title'),
        cell: ({ row }) => (
          <button
            type='button'
            onClick={() => onOpen(row.original.id)}
            className='hover:text-primary max-w-xl min-w-56 text-left font-medium whitespace-normal hover:underline'
          >
            {row.original.title}
          </button>
        ),
      },
      {
        accessorKey: 'category',
        header: t('category'),
        cell: ({ row }) => <CategoryBadge category={row.original.category} />,
      },
      {
        accessorKey: 'subCategory',
        header: t('subCategory'),
        cell: ({ row }) => <span className='text-muted-foreground'>{row.original.subCategory ?? '-'}</span>,
      },
      {
        accessorKey: 'difficulty',
        header: t('difficulty'),
        cell: ({ row }) => <DifficultyBadge difficulty={row.original.difficulty} />,
      },
    ],
    [t, onOpen]
  );
};
