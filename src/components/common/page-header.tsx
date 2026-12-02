import type { LucideIcon } from 'lucide-react';

/** Title block of an app page: tinted icon, title, one-line description and optional actions on the right. */
export function PageHeader({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-4'>
      <div className='flex items-start gap-3'>
        <span className='bg-muted text-foreground flex size-11 shrink-0 items-center justify-center rounded-xl border'>
          <Icon className='size-5' aria-hidden />
        </span>
        <div className='space-y-0.5'>
          <h1 className='text-2xl font-bold'>{title}</h1>
          {description ? <p className='text-muted-foreground text-sm'>{description}</p> : null}
        </div>
      </div>
      {children}
    </div>
  );
}
