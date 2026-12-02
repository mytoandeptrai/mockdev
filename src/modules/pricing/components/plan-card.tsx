'use client';

import { Check } from 'lucide-react';

import type { IPlan, TBillingCycle } from '@/api/billing';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslations } from '@/hooks';
import { formatVnd } from '../format';

interface Props {
  plan: IPlan;
  cycle: TBillingCycle;
  isCurrent: boolean;
  canBuy: boolean;
  isPending: boolean;
  onChoose: () => void;
}

export function PlanCard({ plan, cycle, isCurrent, canBuy, isPending, onChoose }: Props) {
  const { t } = useTranslations('billing.plan');
  const cyclePrice = cycle === 'YEARLY' ? plan.priceYearly : plan.priceMonthly;
  const isSold = !plan.isDefault && cyclePrice > 0;
  // A plan that is not sold for this term shows the price of the term it is sold for.
  const isYearlyPrice = isSold ? cycle === 'YEARLY' : plan.priceYearly > 0 && cycle !== 'YEARLY';
  const price = isSold ? cyclePrice : plan.priceMonthly || plan.priceYearly;
  const features = [
    t('interviews', { count: plan.interviewsPerPeriod }),
    t('cv', { count: plan.cvPerPeriod }),
    plan.interviewsPerDay === null ? t('noDayLimit') : t('perDay', { count: plan.interviewsPerDay }),
    t('everything'),
  ];

  return (
    <article
      className={`bg-card flex flex-col gap-4 rounded-xl border p-5 ${isCurrent ? 'border-primary ring-primary/20 ring-2' : ''}`}
    >
      <div className='space-y-1'>
        <div className='flex items-center justify-between gap-2'>
          <h3 className='text-lg font-semibold'>{plan.name}</h3>
          {isCurrent ? <Badge variant='secondary'>{t('currentBadge')}</Badge> : null}
        </div>
        {plan.description ? <p className='text-muted-foreground text-sm'>{plan.description}</p> : null}
      </div>
      <p className='flex items-baseline gap-1.5'>
        <span className='text-3xl font-bold'>{plan.isDefault ? t('free') : formatVnd(price)}</span>
        <span className='text-muted-foreground text-sm'>
          {plan.isDefault ? t('forever') : t(isYearlyPrice ? 'perYear' : 'perMonth')}
        </span>
      </p>
      <ul className='flex-1 space-y-2 text-sm'>
        {features.map((feature) => (
          <li key={feature} className='flex items-start gap-2'>
            <Check className='mt-0.5 size-4 shrink-0' aria-hidden />
            {feature}
          </li>
        ))}
      </ul>
      {plan.isDefault ? (
        <p className='text-muted-foreground text-center text-sm'>{t('included')}</p>
      ) : (
        <Button
          onClick={onChoose}
          disabled={!isSold || !canBuy || isPending}
          variant={isCurrent ? 'outline' : 'default'}
        >
          {isSold
            ? t(isCurrent ? 'renew' : 'choose', { name: plan.name })
            : t(cycle === 'YEARLY' ? 'notYearly' : 'notMonthly')}
        </Button>
      )}
    </article>
  );
}
