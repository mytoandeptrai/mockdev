'use client';

import { Package, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';

import { type IPlan, useAdminPlansQuery } from '@/api/billing';
import { PageHeader } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTranslations } from '@/hooks';
import { formatVnd } from '@/modules/pricing/format';
import { PlanFormDialog } from './components/plan-form-dialog';

/** Admin settings of the subscription plans: price, allowance and availability. */
export default function AdminPlansPage() {
  const { t } = useTranslations('billing.admin.plans');
  const { data: plans, isError } = useAdminPlansQuery();
  const [dialog, setDialog] = useState<{ plan: IPlan | null } | null>(null);

  return (
    <>
      <PageHeader icon={Package} title={t('title')} description={t('subtitle')}>
        <Button onClick={() => setDialog({ plan: null })}>
          <Plus aria-hidden />
          {t('create')}
        </Button>
      </PageHeader>
      {isError ? <p className='text-destructive text-sm'>{t('loadError')}</p> : null}
      <div className='overflow-x-auto rounded-xl border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('name')}</TableHead>
              <TableHead>{t('priceMonthly')}</TableHead>
              <TableHead>{t('priceYearly')}</TableHead>
              <TableHead>{t('interviews')}</TableHead>
              <TableHead>{t('cv')}</TableHead>
              <TableHead>{t('perDay')}</TableHead>
              <TableHead />
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {(plans ?? []).map((plan) => (
              <TableRow key={plan.id}>
                <TableCell>
                  <p className='font-medium'>{plan.name}</p>
                  <p className='text-muted-foreground text-xs'>{plan.code}</p>
                </TableCell>
                <TableCell>{formatVnd(plan.priceMonthly)}</TableCell>
                <TableCell>{formatVnd(plan.priceYearly)}</TableCell>
                <TableCell>{plan.interviewsPerPeriod}</TableCell>
                <TableCell>{plan.cvPerPeriod}</TableCell>
                <TableCell>{plan.interviewsPerDay ?? t('unlimited')}</TableCell>
                <TableCell>
                  <div className='flex gap-1.5'>
                    {plan.isDefault ? <Badge variant='secondary'>{t('default')}</Badge> : null}
                    <Badge variant={plan.isActive ? 'default' : 'outline'}>
                      {plan.isActive ? t('onSale') : t('offSale')}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell className='text-right'>
                  <Button size='sm' variant='outline' onClick={() => setDialog({ plan })}>
                    <Pencil aria-hidden />
                    {t('edit')}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <PlanFormDialog open={dialog !== null} plan={dialog?.plan ?? null} onClose={() => setDialog(null)} />
    </>
  );
}
