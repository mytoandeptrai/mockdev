import { cn } from '@/lib/utils';

/** Numbered step of the setup flow. */
export function StepCard({
  step,
  title,
  hint,
  children,
  className,
}: {
  step: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('bg-card rounded-xl border p-5 shadow-xs md:p-6', className)}>
      <header className='mb-4 flex items-start gap-3'>
        <span className='bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold'>
          {step}
        </span>
        <div>
          <h2 className='text-lg leading-8 font-semibold'>{title}</h2>
          {hint ? <p className='text-muted-foreground text-sm'>{hint}</p> : null}
        </div>
      </header>
      {children}
    </section>
  );
}
