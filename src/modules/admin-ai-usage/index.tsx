'use client';

import { ChartColumn } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { AI_USAGE_DAYS, type IAiUsageTotals, type TAiUsageDays, useAiUsageQuery } from '@/api/ai-usage';
import { PageHeader } from '@/components/common';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTranslations } from '@/hooks';

const FEATURES = [
  'interview',
  'hint',
  'feedback',
  'outline',
  'resume',
  'job_match',
  'transcription',
  'ingestion',
] as const;

const isFeature = (value: string): value is (typeof FEATURES)[number] => FEATURES.some((feature) => feature === value);

interface IGroupRow extends IAiUsageTotals {
  key: string;
  cells: ReactNode[];
}

/** Admin statistics of the AI calls: what they cost, who and what caused them, and which ones failed. */
export default function AdminAiUsagePage() {
  const { t, locale } = useTranslations('admin.aiUsage');
  const [days, setDays] = useState<TAiUsageDays>(7);
  const { data, isError } = useAiUsageQuery(days);
  const number = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'medium' });

  const cost = (value: number | null) => (value === null ? t('noCost') : money.format(value));
  const duration = (ms: number) => `${number.format(ms)} ms`;
  const feature = (value: string) => (isFeature(value) ? t(`features.${value}`) : value);

  const summary = data
    ? [
        { label: t('cost'), value: cost(data.totals.cost) },
        {
          label: t('calls'),
          value: number.format(data.totals.calls),
          hint: data.totals.calls
            ? t('errorRate', { rate: ((data.totals.errors / data.totals.calls) * 100).toFixed(1) })
            : undefined,
        },
        { label: t('tokensIn'), value: number.format(data.totals.promptTokens) },
        { label: t('tokensOut'), value: number.format(data.totals.completionTokens) },
        { label: t('avgMs'), value: duration(data.totals.avgMs) },
      ]
    : [];

  const group = (title: string, heads: string[], rows: IGroupRow[]) => (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className='overflow-x-auto'>
        <Table>
          <TableHeader>
            <TableRow>
              {heads.map((head) => (
                <TableHead key={head}>{head}</TableHead>
              ))}
              <TableHead className='text-right'>{t('calls')}</TableHead>
              <TableHead className='text-right'>{t('errors')}</TableHead>
              <TableHead className='text-right'>{t('tokensIn')}</TableHead>
              <TableHead className='text-right'>{t('tokensOut')}</TableHead>
              <TableHead className='text-right'>{t('cost')}</TableHead>
              <TableHead className='text-right'>{t('avgMs')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.key}>
                {row.cells.map((cell, index) => (
                  <TableCell key={heads[index]} className='max-w-56 truncate'>
                    {cell}
                  </TableCell>
                ))}
                <TableCell className='text-right tabular-nums'>{number.format(row.calls)}</TableCell>
                <TableCell className={`text-right tabular-nums ${row.errors ? 'text-destructive' : ''}`}>
                  {number.format(row.errors)}
                </TableCell>
                <TableCell className='text-right tabular-nums'>{number.format(row.promptTokens)}</TableCell>
                <TableCell className='text-right tabular-nums'>{number.format(row.completionTokens)}</TableCell>
                <TableCell className='text-right tabular-nums'>{cost(row.cost)}</TableCell>
                <TableCell className='text-right tabular-nums'>{duration(row.avgMs)}</TableCell>
              </TableRow>
            ))}
            {rows.length ? null : (
              <TableRow>
                <TableCell colSpan={heads.length + 6} className='text-muted-foreground h-16 text-center'>
                  {t('empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  return (
    <>
      <PageHeader icon={ChartColumn} title={t('title')} description={t('subtitle')} />
      <Select value={String(days)} onValueChange={(value) => setDays(Number(value) as TAiUsageDays)}>
        <SelectTrigger className='w-48' aria-label={t('period')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {AI_USAGE_DAYS.map((option) => (
            <SelectItem key={option} value={String(option)}>
              {t('days', { days: option })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isError ? <p className='text-destructive text-sm'>{t('loadError')}</p> : null}
      {data ? (
        <>
          <div className='grid grid-cols-2 gap-3 lg:grid-cols-5' data-testid='ai-usage-summary'>
            {summary.map((item) => (
              <Card key={item.label}>
                <CardHeader>
                  <CardDescription>{item.label}</CardDescription>
                  <CardTitle className='text-2xl tabular-nums'>{item.value}</CardTitle>
                  {item.hint ? <p className='text-muted-foreground text-xs'>{item.hint}</p> : null}
                </CardHeader>
              </Card>
            ))}
          </div>
          <p className='text-muted-foreground text-xs'>{t('costHint')}</p>
          {group(
            t('byProvider'),
            [t('provider'), t('model')],
            data.byProvider.map((row) => ({
              ...row,
              key: `${row.providerId}/${row.providerName}/${row.model}`,
              cells: [row.providerName, row.model],
            }))
          )}
          {group(
            t('byFeature'),
            [t('feature')],
            data.byFeature.map((row) => ({ ...row, key: row.feature, cells: [feature(row.feature)] }))
          )}
          {group(
            t('byDay'),
            [t('day')],
            data.byDay.map((row) => ({ ...row, key: row.day, cells: [row.day] }))
          )}
          {group(
            t('topUsers'),
            [t('user')],
            data.topUsers.map((row) => ({ ...row, key: row.userId, cells: [row.email ?? t('deletedUser')] }))
          )}
          <Card>
            <CardHeader>
              <CardTitle>{t('recentErrors')}</CardTitle>
            </CardHeader>
            <CardContent className='overflow-x-auto'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('time')}</TableHead>
                    <TableHead>{t('provider')}</TableHead>
                    <TableHead>{t('feature')}</TableHead>
                    <TableHead>{t('user')}</TableHead>
                    <TableHead>{t('status')}</TableHead>
                    <TableHead>{t('error')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.errors.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className='whitespace-nowrap'>{dateFormat.format(new Date(row.createdAt))}</TableCell>
                      <TableCell>
                        <p className='font-medium'>{row.providerName}</p>
                        <p className='text-muted-foreground text-xs'>{row.model}</p>
                      </TableCell>
                      <TableCell>{feature(row.feature)}</TableCell>
                      <TableCell className='max-w-40 truncate'>{row.email ?? t('system')}</TableCell>
                      <TableCell>{row.status ?? '-'}</TableCell>
                      <TableCell className='max-w-md text-xs break-words whitespace-normal'>{row.error}</TableCell>
                    </TableRow>
                  ))}
                  {data.errors.length ? null : (
                    <TableRow>
                      <TableCell colSpan={6} className='text-muted-foreground h-16 text-center'>
                        -
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      ) : null}
    </>
  );
}
