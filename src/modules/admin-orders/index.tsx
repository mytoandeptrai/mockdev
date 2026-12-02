'use client';

import { ChevronLeft, ChevronRight, Receipt } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  type IAdminPaymentOrder,
  PAYMENT_STATUSES,
  type TPaymentStatus,
  useActivateOrderMutation,
  useAdminOrdersQuery,
} from '@/api/billing';
import { PageHeader } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useDebounce, useTranslations } from '@/hooks';
import { formatVnd } from '@/modules/pricing/format';

const PAGE_SIZE = 10;
const ALL = 'ALL';

/** Admin list of every payment order, with manual confirmation for transfers that could not be matched. */
export default function AdminOrdersPage() {
  const { t, locale } = useTranslations('billing');
  const { t: tCommon } = useTranslations('common');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<TPaymentStatus | undefined>();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { data, isError } = useAdminOrdersQuery({ page, pageSize: PAGE_SIZE, status, search: debouncedSearch });
  const activate = useActivateOrderMutation();
  const [toActivate, setToActivate] = useState<IAdminPaymentOrder | null>(null);
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  const confirmActivate = () => {
    if (!toActivate) return;

    activate.mutate(toActivate.orderCode, {
      onSuccess: () => {
        toast.success(t('admin.orders.activated'));
        setToActivate(null);
      },
      onError: () => toast.error(t('admin.orders.activateFailed')),
    });
  };

  return (
    <>
      <PageHeader icon={Receipt} title={t('admin.orders.title')} description={t('admin.orders.subtitle')} />
      <div className='flex flex-wrap items-center gap-2'>
        <Input
          className='w-full sm:max-w-xs'
          value={search}
          placeholder={t('admin.orders.search')}
          aria-label={t('admin.orders.search')}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <Select
          value={status ?? ALL}
          onValueChange={(value) => {
            setStatus(value === ALL ? undefined : (value as TPaymentStatus));
            setPage(1);
          }}
        >
          <SelectTrigger className='w-44' aria-label={t('history.status')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('admin.orders.allStatuses')}</SelectItem>
            {PAYMENT_STATUSES.map((option) => (
              <SelectItem key={option} value={option}>
                {t(`status.${option}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isError ? <p className='text-destructive text-sm'>{t('admin.orders.loadError')}</p> : null}
      <p className='text-muted-foreground text-sm' aria-live='polite'>
        {data
          ? `${t('admin.orders.total', { count: data.total })} · ${t('admin.orders.revenue', { amount: formatVnd(data.revenue) })}`
          : null}
      </p>
      <div className='overflow-x-auto rounded-xl border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('history.order')}</TableHead>
              <TableHead>{t('admin.orders.user')}</TableHead>
              <TableHead>{t('history.plan')}</TableHead>
              <TableHead>{t('history.amount')}</TableHead>
              <TableHead>{t('admin.orders.paid')}</TableHead>
              <TableHead>{t('history.status')}</TableHead>
              <TableHead>{t('admin.orders.note')}</TableHead>
              <TableHead>{t('history.date')}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.items ?? []).map((order) => (
              <TableRow key={order.orderCode}>
                <TableCell>#{order.orderCode}</TableCell>
                <TableCell>
                  <p className='max-w-48 truncate font-medium'>{order.user.fullName ?? order.user.email}</p>
                  {order.user.fullName ? (
                    <p className='text-muted-foreground max-w-48 truncate text-xs'>{order.user.email}</p>
                  ) : null}
                </TableCell>
                <TableCell>
                  {order.planName} · {t(`cycle.${order.cycle}`)}
                </TableCell>
                <TableCell>{formatVnd(order.amount)}</TableCell>
                <TableCell>{order.amountPaid === null ? '-' : formatVnd(order.amountPaid)}</TableCell>
                <TableCell>
                  <Badge variant={order.status === 'PAID' ? 'default' : 'outline'}>{t(`status.${order.status}`)}</Badge>
                </TableCell>
                <TableCell className='max-w-40 truncate text-xs'>{order.note ?? order.reference ?? '-'}</TableCell>
                <TableCell>{dateFormat.format(new Date(order.createdAt))}</TableCell>
                <TableCell className='text-right'>
                  {order.status === 'PAID' ? null : (
                    <Button size='sm' variant='outline' onClick={() => setToActivate(order)}>
                      {t('admin.orders.activate')}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {data && !data.items.length ? (
              <TableRow>
                <TableCell colSpan={9} className='text-muted-foreground h-24 text-center'>
                  {tCommon('noResults')}
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
      {totalPages > 1 ? (
        <div className='flex items-center justify-end gap-2'>
          <Button
            size='icon'
            variant='outline'
            disabled={page <= 1}
            aria-label={t('admin.orders.previousPage')}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <span className='text-muted-foreground text-sm'>{t('admin.orders.page', { page, total: totalPages })}</span>
          <Button
            size='icon'
            variant='outline'
            disabled={page >= totalPages}
            aria-label={t('admin.orders.nextPage')}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      ) : null}

      <Dialog open={toActivate !== null} onOpenChange={(next) => !next && !activate.isPending && setToActivate(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.orders.activateTitle', { code: toActivate?.orderCode ?? 0 })}</DialogTitle>
            <DialogDescription>
              {t('admin.orders.activateDescription', {
                plan: toActivate?.planName ?? '',
                user: toActivate?.user.email ?? '',
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => setToActivate(null)} disabled={activate.isPending}>
              {tCommon('cancel')}
            </Button>
            <Button onClick={confirmActivate} disabled={activate.isPending}>
              {t('admin.orders.activate')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
