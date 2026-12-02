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
    <section className={cn('surface p-5 md:p-6', className)}>
      <header className='mb-4 flex items-start gap-3'>
        <span className='bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold shadow-sm'>
          {step}
        </span>
        <div>
          <h2 className='text-lg leading-9 font-semibold'>{title}</h2>
          {hint ? <p className='text-muted-foreground text-sm'>{hint}</p> : null}
        </div>
      </header>
      {children}
    </section>
  );
}
