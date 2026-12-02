'use client';

import { CircleCheck, CircleX, Loader } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';

import { useCancelOrderMutation, useMockPayOrderMutation, useOrderQuery } from '@/api/billing';
import { billingQueryKeys } from '@/api/billing/keys';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslations } from '@/hooks';
import { useQueryClient } from '@tanstack/react-query';
import { formatVnd } from '../format';

const formatCountdown = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

/** Time left of the payment window, ticking every second. */
const useCountdown = (expiresAt: string | undefined) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;

    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(timer);
  }, [expiresAt]);

  return expiresAt ? new Date(expiresAt).getTime() - now : 0;
};

/** Payment of one order: QR and transfer details while it waits, then the outcome. Polls until it settles. */
export function CheckoutDialog({ orderCode, onClose }: { orderCode: number | null; onClose: () => void }) {
  const { t } = useTranslations('billing.checkout');
  const queryClient = useQueryClient();
  const { data: order } = useOrderQuery(orderCode);
  const cancel = useCancelOrderMutation();
  const mockPay = useMockPayOrderMutation();
  const remaining = useCountdown(order?.status === 'PENDING' ? order.expiresAt : undefined);
  const status = order?.status;

  // The plan and the usage change the moment the order is paid.
  useEffect(() => {
    if (status && status !== 'PENDING') {
      queryClient.invalidateQueries({ queryKey: billingQueryKeys.me() });
      queryClient.invalidateQueries({ queryKey: billingQueryKeys.orders() });
    }
  }, [status, queryClient]);

  const setOrder = (next: NonNullable<typeof order>) =>
    queryClient.setQueryData(billingQueryKeys.order(next.orderCode), next);
  const isBusy = cancel.isPending || mockPay.isPending;
  const rows = order?.transfer
    ? [
        [t('amount'), formatVnd(order.amount)],
        [t('bank'), order.transfer.bin],
        [t('account'), order.transfer.accountNumber],
        [t('accountName'), order.transfer.accountName],
        [t('content'), order.transfer.description],
      ]
    : [];

  const renderBody = () => {
    if (!order) {
      return (
        <div className='flex justify-center py-10'>
          <Loader className='size-6 animate-spin' aria-hidden />
        </div>
      );
    }

    if (order.status === 'PAID') {
      return (
        <div className='flex flex-col items-center gap-2 py-6 text-center'>
          <CircleCheck className='size-12 text-emerald-600' aria-hidden />
          <p className='text-lg font-semibold'>{t('paidTitle')}</p>
          <p className='text-muted-foreground text-sm'>{t('paidDescription', { plan: order.planName })}</p>
        </div>
      );
    }

    if (order.status !== 'PENDING') {
      return (
        <div className='flex flex-col items-center gap-2 py-6 text-center'>
          <CircleX className='text-muted-foreground size-12' aria-hidden />
          <p className='text-lg font-semibold'>{t('closedTitle')}</p>
          <p className='text-muted-foreground text-sm'>
            {t(order.status === 'FAILED' ? 'failedDescription' : 'closedDescription')}
          </p>
        </div>
      );
    }

    return (
      <div className='space-y-4'>
        {order.mock ? (
          <div className='bg-muted space-y-1 rounded-lg border border-dashed p-4 text-sm'>
            <p className='font-medium'>{t('mockTitle')}</p>
            <p className='text-muted-foreground'>{t('mockDescription')}</p>
            <p className='pt-1 font-semibold'>
              {t('amount')}: {formatVnd(order.amount)}
            </p>
          </div>
        ) : (
          <div className='grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center'>
            {order.transfer?.qrCode ? (
              <div className='mx-auto rounded-lg border bg-white p-3'>
                <QRCodeSVG value={order.transfer.qrCode} size={176} />
              </div>
            ) : null}
            <dl className='space-y-1.5 text-sm'>
              {rows.map(([label, value]) => (
                <div key={label} className='flex justify-between gap-3'>
                  <dt className='text-muted-foreground'>{label}</dt>
                  <dd className='text-right font-medium break-all'>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <p className='text-muted-foreground flex items-center gap-2 text-sm' aria-live='polite'>
          <Loader className='size-4 animate-spin' aria-hidden />
          {t('waiting')} {t('expiresIn', { time: formatCountdown(remaining) })}
        </p>
      </div>
    );
  };

  return (
    <Dialog open={orderCode !== null} onOpenChange={(next) => !next && !isBusy && onClose()}>
      <DialogContent className='sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('title', { plan: order?.planName ?? '' })}</DialogTitle>
          <DialogDescription>
            {orderCode === null ? '' : t('order', { code: orderCode })}
            {order?.status === 'PENDING' && !order.mock ? ` · ${t('description')}` : ''}
          </DialogDescription>
        </DialogHeader>
        {renderBody()}
        <DialogFooter>
          {order?.status === 'PENDING' ? (
            <>
              <Button
                variant='ghost'
                disabled={isBusy}
                onClick={() => cancel.mutate(order.orderCode, { onSuccess: setOrder })}
              >
                {t('cancel')}
              </Button>
              {order.checkoutUrl ? (
                <Button variant='outline' asChild>
                  <a href={order.checkoutUrl} target='_blank' rel='noreferrer'>
                    {t('openPayos')}
                  </a>
                </Button>
              ) : null}
              {order.mock ? (
                <Button disabled={isBusy} onClick={() => mockPay.mutate(order.orderCode, { onSuccess: setOrder })}>
                  {mockPay.isPending ? <Loader className='animate-spin' aria-hidden /> : null}
                  {t('mockPay')}
                </Button>
              ) : null}
            </>
          ) : (
            <Button onClick={onClose}>{t('done')}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
