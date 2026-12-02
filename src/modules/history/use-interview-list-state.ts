import { useCallback, useMemo, useState } from 'react';

import type { IInterviewListParams } from '@/api/interview';
import { DEFAULT_PAGINATION, SEARCH_DEBOUNCE_MS } from '@/constants/const';
import { useDebounce } from '@/hooks/use-debounce';
import { EMPTY_INTERVIEW_FILTERS, type InterviewFilters } from './components/interview-filters';

/** Filters + pagination of an interview history table. Changing a filter goes back to the first page. */
export function useInterviewListState() {
  const [filters, setFiltersState] = useState<InterviewFilters>(EMPTY_INTERVIEW_FILTERS);
  const [pagination, setPagination] = useState<{ pageIndex: number; pageSize: number }>({ ...DEFAULT_PAGINATION });
  const search = useDebounce(filters.search, SEARCH_DEBOUNCE_MS);

  const setFilters = useCallback((next: InterviewFilters) => {
    setFiltersState(next);
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  }, []);

  const params = useMemo<IInterviewListParams>(
    () => ({
      page: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
      status: filters.status,
      mode: filters.mode,
      search: search.trim() || undefined,
    }),
    [pagination, filters.status, filters.mode, search]
  );

  return { filters, setFilters, setPagination, params };
}
