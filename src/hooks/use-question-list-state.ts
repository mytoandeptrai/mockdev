import { useCallback, useMemo, useState } from 'react';

import type { IQuestionListParams } from '@/api/questions';
import { DEFAULT_PAGINATION, SEARCH_DEBOUNCE_MS } from '@/constants/const';
import { useDebounce } from '@/hooks/use-debounce';

type Filters = Pick<IQuestionListParams, 'category' | 'subCategory' | 'difficulty' | 'status'> & { search: string };

/** Filters + pagination of a question table. Changing a filter goes back to the first page. */
export function useQuestionListState() {
  const [filters, setFiltersState] = useState<Filters>({ search: '' });
  const [pagination, setPagination] = useState<{ pageIndex: number; pageSize: number }>({ ...DEFAULT_PAGINATION });
  const search = useDebounce(filters.search, SEARCH_DEBOUNCE_MS);

  const setFilters = useCallback((next: Filters) => {
    setFiltersState(next);
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  }, []);

  const params = useMemo<IQuestionListParams>(
    () => ({
      page: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
      category: filters.category,
      subCategory: filters.subCategory,
      difficulty: filters.difficulty,
      status: filters.status,
      search: search.trim() || undefined,
    }),
    [pagination, filters.category, filters.subCategory, filters.difficulty, filters.status, search]
  );

  return { filters, setFilters, setPagination, params };
}
