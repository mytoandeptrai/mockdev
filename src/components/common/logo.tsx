import { MessagesSquare } from 'lucide-react';

import { siteConfig } from '@/config/site';
import { cn } from '@/lib/utils';

/** Product mark: icon plus wordmark (`compact` hides the wordmark, e.g. in the collapsed sidebar). */
export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('flex items-center gap-2 font-semibold tracking-tight', className)}>
      <span className='bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg shadow-sm'>
        <MessagesSquare className='size-4' aria-hidden />
      </span>
      {compact ? (
        <span className='sr-only'>{siteConfig.name}</span>
      ) : (
        <span className='text-lg'>{siteConfig.name}</span>
      )}
    </span>
  );
}
