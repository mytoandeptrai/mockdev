'use client';

import { type IUsageCounter, useEntitlementQuery } from '@/api/billing';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslations } from '@/hooks';

function Meter({ label, counter }: { label: string; counter: IUsageCounter }) {
  const { t } = useTranslations('billing.current');
  const { used, limit } = counter;
  const percent = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;

  return (
    <div className='space-y-1.5'>
      <p className='text-sm font-medium'>{label}</p>
      <div className='bg-muted h-2 overflow-hidden rounded-full' aria-hidden>
        <div
          className={`h-full rounded-full ${limit !== null && used >= limit ? 'bg-destructive' : 'bg-primary'}`}
          style={{ width: `${limit === null ? 0 : percent}%` }}
        />
      </div>
      <p className='text-muted-foreground text-xs'>
        {limit === null ? t('noLimit', { used }) : t('of', { used, limit })}
      </p>
    </div>
  );
}

/** The signed-in user's plan and how much of its allowance is used. */
export function UsageCard() {
  const { t, locale } = useTranslations('billing.current');
  const { data, isError } = useEntitlementQuery();
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });

  if (isError) return <p className='text-destructive text-sm'>{t('loadError')}</p>;
  if (!data) return <Skeleton className='h-40 w-full rounded-xl' />;

  const status = data.expiresAt ? t('expires', { date: dateFormat.format(new Date(data.expiresAt)) }) : t('free');

  return (
    <section className='bg-card space-y-4 rounded-xl border p-5' aria-labelledby='current-plan-title'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex items-center gap-2'>
          <h2 id='current-plan-title' className='text-muted-foreground text-sm'>
            {t('title')}
          </h2>
          <Badge>{data.planName}</Badge>
        </div>
        <p className='text-muted-foreground text-sm'>
          {data.isUnlimited
            ? t('unlimited')
            : `${status} · ${t('refill', { date: dateFormat.format(new Date(data.periodEndsAt)) })}`}
        </p>
      </div>
      <div className='grid gap-5 sm:grid-cols-3'>
        <Meter label={t('interviews')} counter={data.interviews} />
        <Meter label={t('cv')} counter={data.cv} />
        <Meter label={t('today')} counter={data.interviewsToday} />
      </div>
    </section>
  );
}
