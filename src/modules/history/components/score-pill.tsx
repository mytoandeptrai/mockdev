import { cn } from '@/lib/utils';

const tone = (score: number) => {
  if (score >= 7) return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';

  return score >= 4
    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
    : 'bg-rose-500/10 text-rose-700 dark:text-rose-300';
};

/** Overall score of an interview, tinted by how good it is. A dash while there is no feedback. */
export function ScorePill({ score, className }: { score: number | null; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex min-w-12 items-center justify-center rounded-lg px-2 py-1 text-sm font-bold tabular-nums',
        score === null ? 'bg-muted text-muted-foreground' : tone(score),
        className
      )}
    >
      {score === null ? '-' : score.toFixed(1)}
    </span>
  );
}
