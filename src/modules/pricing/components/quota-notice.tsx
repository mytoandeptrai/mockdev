'use client';

import { TriangleAlert } from 'lucide-react';

import type { TQuotaErrorCode, TUsageKind } from '@/api/billing';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';

/** Shown where a metered action was refused: says which limit was hit and links to the plans. */
export function QuotaNotice({ code, kind }: { code: TQuotaErrorCode; kind: TUsageKind }) {
  const { t } = useTranslations('billing.quota');

  return (
    <div
      role='alert'
      className='border-destructive/40 bg-destructive/5 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4'
    >
      <p className='flex items-start gap-2 text-sm'>
        <TriangleAlert className='text-destructive mt-0.5 size-4 shrink-0' aria-hidden />
        {code === 'quota_day' ? t('quota_day') : t(`quota_period_${kind}`)}
      </p>
      <Button size='sm' asChild>
        <Link href={ROUTES.BILLING}>{t('upgrade')}</Link>
      </Button>
    </div>
  );
}
