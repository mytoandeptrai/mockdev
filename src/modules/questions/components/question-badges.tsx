'use client';

import type { Difficulty, QuestionCategory, QuestionStatus } from '@/api/questions';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from '@/hooks';
import { cn } from '@/lib/utils';

const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  JUNIOR:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
  MID: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300',
  SENIOR: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300',
};

const CATEGORY_STYLES: Record<QuestionCategory, string> = {
  FRONTEND: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  BACKEND: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  SYSTEM_DESIGN: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  CS_FUNDAMENTALS: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  BEHAVIORAL: 'bg-pink-500/10 text-pink-700 dark:text-pink-300',
};

const STATUS_STYLES: Record<QuestionStatus, string> = {
  APPROVED: DIFFICULTY_STYLES.JUNIOR,
  PENDING_REVIEW: DIFFICULTY_STYLES.MID,
  DRAFT: 'text-muted-foreground',
  ARCHIVED: 'bg-muted text-muted-foreground',
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const { t } = useTranslations('questions.difficulty');

  return (
    <Badge variant='outline' className={cn('whitespace-nowrap', DIFFICULTY_STYLES[difficulty])}>
      {t(difficulty)}
    </Badge>
  );
}

export function CategoryBadge({ category }: { category: QuestionCategory }) {
  const { t } = useTranslations('questions.category');

  return (
    <Badge variant='secondary' className={cn('whitespace-nowrap', CATEGORY_STYLES[category])}>
      {t(category)}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: QuestionStatus }) {
  const { t } = useTranslations('questions.status');

  return (
    <Badge variant='outline' className={cn('whitespace-nowrap', STATUS_STYLES[status])}>
      {t(status)}
    </Badge>
  );
}
