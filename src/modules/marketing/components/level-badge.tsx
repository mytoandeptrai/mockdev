import type { Difficulty } from '@/api/questions/type';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const STYLES: Record<Difficulty, string> = {
  JUNIOR:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
  MID: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300',
  SENIOR: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300',
};

/** Server-rendered difficulty badge (the in-app one is a client component). */
export function LevelBadge({ difficulty, label }: { difficulty: Difficulty; label: string }) {
  return (
    <Badge variant='outline' className={cn('whitespace-nowrap', STYLES[difficulty])}>
      {label}
    </Badge>
  );
}
