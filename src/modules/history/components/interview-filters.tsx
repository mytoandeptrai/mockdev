'use client';

import { Search, X } from 'lucide-react';

import { type IInterviewListParams, INTERVIEW_MODES, INTERVIEW_STATUSES } from '@/api/interview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslations } from '@/hooks';

const ALL = '__all__';

export type InterviewFilters = Pick<IInterviewListParams, 'status' | 'mode'> & { search: string };

export const EMPTY_INTERVIEW_FILTERS: InterviewFilters = { search: '' };

interface Props {
  value: InterviewFilters;
  onChange: (value: InterviewFilters) => void;
  /** Admin view: adds the search by candidate. */
  withSearch?: boolean;
}

/** Filter bar of the interview history tables: status and mode (and candidate search for admins). */
export function InterviewFiltersBar({ value, onChange, withSearch = false }: Props) {
  const { t } = useTranslations('interview');
  const { t: tCommon } = useTranslations('common');
  const isFiltered = Boolean(value.search || value.status || value.mode);
  const pick = <T extends string>(selected: string) => (selected === ALL ? undefined : (selected as T));

  return (
    <div className='flex flex-col gap-3 lg:flex-row lg:items-center'>
      {withSearch ? (
        <div className='relative flex-1'>
          <Search className='text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2' aria-hidden />
          <Input
            type='search'
            value={value.search}
            onChange={(event) => onChange({ ...value, search: event.target.value })}
            placeholder={t('history.searchPlaceholder')}
            aria-label={tCommon('search')}
            className='pl-9'
          />
        </div>
      ) : null}
      <div className='flex flex-wrap gap-3'>
        <Select
          value={value.status ?? ALL}
          onValueChange={(selected) => onChange({ ...value, status: pick(selected) })}
        >
          <SelectTrigger className='w-44' aria-label={t('history.columns.status')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('history.allStatuses')}</SelectItem>
            {INTERVIEW_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {t(`status.${status}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={value.mode ?? ALL} onValueChange={(selected) => onChange({ ...value, mode: pick(selected) })}>
          <SelectTrigger className='w-52' aria-label={t('history.columns.mode')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('history.allModes')}</SelectItem>
            {INTERVIEW_MODES.map((mode) => (
              <SelectItem key={mode} value={mode}>
                {t(`mode.${mode}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isFiltered ? (
          <Button variant='ghost' onClick={() => onChange(EMPTY_INTERVIEW_FILTERS)}>
            <X className='size-4' />
            {t('history.resetFilters')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
