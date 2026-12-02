import { cn } from '@/lib/utils';

const BARS = [0, 0.15, 0.3, 0.45, 0.6, 0.45, 0.3, 0.15, 0].map((delay, position) => ({ delay, id: `bar-${position}` }));

/** Animated bars while audio is flowing (interviewer speaking or microphone listening); flat otherwise. */
export function AudioWave({ active, className }: { active: boolean; className?: string }) {
  return (
    <span className={cn('flex h-8 items-center gap-1', className)} aria-hidden>
      {BARS.map(({ delay, id }) => (
        <span
          key={id}
          className={cn('h-full w-1 rounded-full bg-current', active ? 'audio-wave-bar' : 'scale-y-[0.2] opacity-40')}
          style={active ? { animationDelay: `${delay}s` } : undefined}
        />
      ))}
    </span>
  );
}
