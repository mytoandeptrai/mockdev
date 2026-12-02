'use client';

import { Search, X } from 'lucide-react';

import {
  DIFFICULTIES,
  type IQuestionListParams,
  QUESTION_CATEGORIES,
  QUESTION_STATUSES,
  useSubCategoriesQuery,
} from '@/api/questions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslations } from '@/hooks';

const ALL = '__all__';

export type QuestionFilters = Pick<IQuestionListParams, 'category' | 'subCategory' | 'difficulty' | 'status'> & {
  search: string;
};

export const EMPTY_FILTERS: QuestionFilters = { search: '' };

interface Props {
  value: QuestionFilters;
  onChange: (value: QuestionFilters) => void;
  /** Admin view: adds the status filter. */
  withStatus?: boolean;
}

/** Filter bar shared by the explorer and the admin table: search, category, topic, level (and status). */
export function QuestionFiltersBar({ value, onChange, withStatus = false }: Props) {
  const { t } = useTranslations('questions');
  const { t: tCommon } = useTranslations('common');
  const { data: subCategories = [] } = useSubCategoriesQuery(value.category);
  const isFiltered = Boolean(value.search || value.category || value.subCategory || value.difficulty || value.status);
  const pick = <T extends string>(selected: string) => (selected === ALL ? undefined : (selected as T));

  return (
    <div className='flex flex-col gap-3 lg:flex-row lg:items-center'>
      <div className='relative flex-1'>
        <Search className='text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2' aria-hidden />
        <Input
          type='search'
          value={value.search}
          onChange={(event) => onChange({ ...value, search: event.target.value })}
          placeholder={t('searchPlaceholder')}
          aria-label={tCommon('search')}
          className='pl-9'
        />
      </div>
      <div className='flex flex-wrap gap-3'>
        <Select
          value={value.category ?? ALL}
          onValueChange={(selected) => onChange({ ...value, category: pick(selected), subCategory: undefined })}
        >
          <SelectTrigger className='w-44' aria-label={t('columns.category')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('allCategories')}</SelectItem>
            {QUESTION_CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>
                {t(`category.${category}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={value.subCategory ?? ALL}
          onValueChange={(selected) => onChange({ ...value, subCategory: pick(selected) })}
        >
          <SelectTrigger className='w-44' aria-label={t('columns.subCategory')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('allSubCategories')}</SelectItem>
            {subCategories.map((subCategory) => (
              <SelectItem key={subCategory} value={subCategory}>
                {subCategory}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={value.difficulty ?? ALL}
          onValueChange={(selected) => onChange({ ...value, difficulty: pick(selected) })}
        >
          <SelectTrigger className='w-36' aria-label={t('columns.difficulty')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('allDifficulties')}</SelectItem>
            {DIFFICULTIES.map((difficulty) => (
              <SelectItem key={difficulty} value={difficulty}>
                {t(`difficulty.${difficulty}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {withStatus ? (
          <Select
            value={value.status ?? ALL}
            onValueChange={(selected) => onChange({ ...value, status: pick(selected) })}
          >
            <SelectTrigger className='w-40' aria-label={t('columns.status')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{tCommon('all')}</SelectItem>
              {QUESTION_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {t(`status.${status}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        {isFiltered ? (
          <Button variant='ghost' onClick={() => onChange(EMPTY_FILTERS)}>
            <X className='size-4' />
            {t('resetFilters')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
