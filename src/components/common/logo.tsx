import { siteConfig } from '@/config/site';
import { cn } from '@/lib/utils';

/** The brand mark: a white "S" on a dark rounded square (same drawing as `public/icon.svg`). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 64 64' className={cn('size-8 shrink-0', className)} aria-hidden>
      <rect width='64' height='64' rx='14' className='fill-neutral-950 dark:fill-neutral-50' />
      <path
        d='M43 21H28.5a7.5 7.5 0 0 0 0 15h7a7.5 7.5 0 0 1 0 15H21'
        fill='none'
        strokeWidth='6.5'
        strokeLinecap='round'
        strokeLinejoin='round'
        className='stroke-neutral-50 dark:stroke-neutral-950'
      />
    </svg>
  );
}

/** Product mark: icon plus wordmark (`compact` hides the wordmark, e.g. in the collapsed sidebar). */
export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('flex items-center gap-2 font-semibold tracking-tight', className)}>
      <LogoMark />
      {compact ? (
        <span className='sr-only'>{siteConfig.name}</span>
      ) : (
        <span className='text-lg'>{siteConfig.name}</span>
      )}
    </span>
  );
}
