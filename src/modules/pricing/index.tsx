'use client';

import { CreditCard } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  BILLING_CYCLES,
  getApiErrorCode,
  type TBillingCycle,
  useCreateOrderMutation,
  useEntitlementQuery,
  useOrdersQuery,
  usePlansQuery,
} from '@/api/billing';
import { PageHeader } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { useRouter } from '@/i18n/navigation';
import { CheckoutDialog } from './components/checkout-dialog';
import { PlanCard } from './components/plan-card';
import { UsageCard } from './components/usage-card';
import { formatVnd } from './format';

/** Plans, the user's current allowance and payments. `?order=<code>` (the PayOS return URL) reopens that payment. */
export default function PricingPage() {
  const { t, locale } = useTranslations('billing');
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnedOrder = Number(searchParams.get('order')) || null;
  const { data: plans } = usePlansQuery();
  const { data: entitlement } = useEntitlementQuery();
  const { data: orders } = useOrdersQuery();
  const createOrder = useCreateOrderMutation();
  const [cycle, setCycle] = useState<TBillingCycle>('MONTHLY');
  const [openOrder, setOpenOrder] = useState<number | null>(returnedOrder);
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  // The best yearly discount on offer, shown on the cycle switch.
  const yearlySaving = Math.max(
    0,
    ...(plans ?? [])
      .filter((plan) => plan.priceMonthly > 0 && plan.priceYearly > 0)
      .map((plan) => Math.round((1 - plan.priceYearly / (plan.priceMonthly * 12)) * 100))
  );

  const choose = (planId: string) =>
    createOrder.mutate(
      { planId, cycle },
      {
        onSuccess: (order) => setOpenOrder(order.orderCode),
        onError: (error) =>
          toast.error(getApiErrorCode(error) === 'payment_closed' ? t('closed') : t('checkout.createFailed')),
      }
    );

  const closeCheckout = () => {
    setOpenOrder(null);
    // Drop `?order=` so a reload does not reopen a finished payment.
    if (returnedOrder) router.replace(ROUTES.PRICING);
  };

  return (
    <>
      <PageHeader icon={CreditCard} title={t('title')} description={t('subtitle')} />
      <UsageCard />

      {entitlement && !entitlement.paymentOpen ? (
        <p className='bg-muted rounded-lg border px-4 py-3 text-sm'>{t('closed')}</p>
      ) : null}
      {entitlement?.paymentMock ? (
        <p className='bg-muted rounded-lg border border-dashed px-4 py-3 text-sm'>{t('mockNotice')}</p>
      ) : null}

      <div className='flex flex-wrap items-center gap-2' role='group' aria-label={t('cycle.label')}>
        {BILLING_CYCLES.map((option) => (
          <Button
            key={option}
            size='sm'
            variant={cycle === option ? 'default' : 'outline'}
            aria-pressed={cycle === option}
            onClick={() => setCycle(option)}
          >
            {t(`cycle.${option}`)}
          </Button>
        ))}
        {yearlySaving > 0 ? <Badge variant='secondary'>{t('cycle.save', { percent: yearlySaving })}</Badge> : null}
      </div>

      <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
        {plans
          ? plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                cycle={cycle}
                isCurrent={entitlement?.planId === plan.id}
                canBuy={Boolean(entitlement?.paymentOpen)}
                isPending={createOrder.isPending}
                onChoose={() => choose(plan.id)}
              />
            ))
          : [0, 1, 2].map((key) => <Skeleton key={key} className='h-80 rounded-xl' />)}
      </div>

      <section className='space-y-3' aria-labelledby='payment-history-title'>
        <h2 id='payment-history-title' className='text-lg font-semibold'>
          {t('history.title')}
        </h2>
        {orders?.length ? (
          <div className='overflow-x-auto rounded-xl border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('history.order')}</TableHead>
                  <TableHead>{t('history.plan')}</TableHead>
                  <TableHead>{t('history.amount')}</TableHead>
                  <TableHead>{t('history.status')}</TableHead>
                  <TableHead>{t('history.date')}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.orderCode}>
                    <TableCell>#{order.orderCode}</TableCell>
                    <TableCell>
                      {order.planName} · {t(`cycle.${order.cycle}`)}
                    </TableCell>
                    <TableCell>{formatVnd(order.amount)}</TableCell>
                    <TableCell>
                      <Badge variant={order.status === 'PAID' ? 'default' : 'outline'}>
                        {t(`status.${order.status}`)}
                      </Badge>
                    </TableCell>
                    <TableCell>{dateFormat.format(new Date(order.createdAt))}</TableCell>
                    <TableCell className='text-right'>
                      {order.status === 'PENDING' ? (
                        <Button size='sm' variant='outline' onClick={() => setOpenOrder(order.orderCode)}>
                          {t('history.resume')}
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className='text-muted-foreground text-sm'>{orders ? t('history.empty') : null}</p>
        )}
      </section>

      <CheckoutDialog orderCode={openOrder} onClose={closeCheckout} />
    </>
  );
}
