'use client';

import { ArrowLeft, Loader } from 'lucide-react';
import { useState } from 'react';

import { useAdminUserQuery } from '@/api/admin-users';
import type { IUsageCounter } from '@/api/billing';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link, useRouter } from '@/i18n/navigation';
import { ScorePill } from '@/modules/history/components/score-pill';
import { formatVnd } from '@/modules/pricing/format';
import { UserActions } from './components/user-actions';
import { UserBadges } from './components/user-badges';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className='surface p-4'>
      <p className='text-muted-foreground text-xs'>{label}</p>
      <p className='mt-1 text-lg font-semibold tabular-nums'>{value}</p>
    </div>
  );
}

/** One account for admins: plan and usage, queued terms, recent interviews and payments, with the same actions. */
export default function AdminUserDetailPage({ userId, currentUserId }: { userId: string; currentUserId: string }) {
  const { t, locale } = useTranslations('admin.users');
  const { t: tBilling } = useTranslations('billing');
  const { t: tInterview } = useTranslations('interview');
  const router = useRouter();
  const { data: user, isLoading, isError } = useAdminUserQuery(userId);
  const [isDeleted, setIsDeleted] = useState(false);

  // The account is gone and the list is opening: its detail request now fails, which is not an error to show.
  if (isLoading || isDeleted) return <Loader className='text-muted-foreground mx-auto mt-20 size-6 animate-spin' />;
  if (isError || !user) return <p className='text-destructive text-sm'>{t('loadError')}</p>;

  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const dateTimeFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const counter = ({ used, limit }: IUsageCounter) => (limit === null ? `${used} / ∞` : `${used} / ${limit}`);
  const { entitlement } = user;

  return (
    <>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div className='min-w-0 space-y-1'>
          <h1 className='truncate text-xl font-bold'>{user.fullName ?? user.email}</h1>
          <p className='text-muted-foreground truncate text-sm'>
            {user.email} · {t('joinedOn', { date: dateFormat.format(new Date(user.createdAt)) })}
          </p>
          <UserBadges user={user} />
        </div>
        <div className='flex items-center gap-2'>
          <Button variant='outline' asChild>
            <Link href={ROUTES.ADMIN_USERS}>
              <ArrowLeft className='size-4' />
              {t('back')}
            </Link>
          </Button>
          <UserActions
            user={user}
            isSelf={user.id === currentUserId}
            onDeleted={() => {
              setIsDeleted(true);
              router.replace(ROUTES.ADMIN_USERS);
            }}
          />
        </div>
      </div>

      <section className='space-y-3'>
        <h2 className='font-semibold'>{t('planAndUsage')}</h2>
        <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
          <Stat
            label={t('plan')}
            value={`${entitlement.planName}${entitlement.cycle ? ` · ${tBilling(`cycle.${entitlement.cycle}`)}` : ''}`}
          />
          <Stat label={t('usedInterviews')} value={counter(entitlement.interviews)} />
          <Stat label={t('usedCv')} value={counter(entitlement.cv)} />
          <Stat label={t('usedToday')} value={counter(entitlement.interviewsToday)} />
        </div>
        <p className='text-muted-foreground text-sm'>
          {t('periodEnds', { date: dateFormat.format(new Date(entitlement.periodEndsAt)) })} ·{' '}
          {t('totals', { interviews: user.interviewCount, saved: user.savedQuestionCount, cv: user.resumeCount })}
        </p>
        {user.terms.length ? (
          <div className='overflow-x-auto rounded-xl border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('plan')}</TableHead>
                  <TableHead>{t('from')}</TableHead>
                  <TableHead>{t('to')}</TableHead>
                  <TableHead>{t('source')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {user.terms.map((term) => (
                  <TableRow key={term.id}>
                    <TableCell>
                      {term.planName} · {tBilling(`cycle.${term.cycle}`)}
                    </TableCell>
                    <TableCell>{dateFormat.format(new Date(term.startsAt))}</TableCell>
                    <TableCell>{dateFormat.format(new Date(term.expiresAt))}</TableCell>
                    <TableCell>
                      <Badge variant='outline'>{t(term.isGranted ? 'granted' : 'paid')}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : null}
      </section>

      <section className='space-y-3'>
        <h2 className='font-semibold'>{t('recentInterviews')}</h2>
        {user.interviews.length ? (
          <div className='overflow-x-auto rounded-xl border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('interview')}</TableHead>
                  <TableHead>{t('mode')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('score')}</TableHead>
                  <TableHead>{t('date')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {user.interviews.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell>
                      <Link
                        href={buildRoute(ROUTES.ADMIN_INTERVIEW, { sessionId: session.id })}
                        className='block max-w-64 truncate font-medium underline-offset-4 hover:underline'
                      >
                        {session.questionTitle ?? session.targetRole}
                      </Link>
                    </TableCell>
                    <TableCell>{tInterview(`mode.${session.mode}`)}</TableCell>
                    <TableCell>
                      <Badge variant='outline'>{tInterview(`status.${session.status}`)}</Badge>
                    </TableCell>
                    <TableCell>
                      <ScorePill score={session.overallScore} />
                    </TableCell>
                    <TableCell>{dateTimeFormat.format(new Date(session.createdAt))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className='text-muted-foreground text-sm'>{t('noInterviews')}</p>
        )}
      </section>

      <section className='space-y-3'>
        <h2 className='font-semibold'>{t('payments')}</h2>
        {user.orders.length ? (
          <div className='overflow-x-auto rounded-xl border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tBilling('history.order')}</TableHead>
                  <TableHead>{t('plan')}</TableHead>
                  <TableHead>{tBilling('history.amount')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('date')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {user.orders.map((order) => (
                  <TableRow key={order.orderCode}>
                    <TableCell>#{order.orderCode}</TableCell>
                    <TableCell>
                      {order.planName} · {tBilling(`cycle.${order.cycle}`)}
                    </TableCell>
                    <TableCell>{formatVnd(order.amount)}</TableCell>
                    <TableCell>
                      <Badge variant={order.status === 'PAID' ? 'default' : 'outline'}>
                        {tBilling(`status.${order.status}`)}
                      </Badge>
                    </TableCell>
                    <TableCell>{dateTimeFormat.format(new Date(order.createdAt))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className='text-muted-foreground text-sm'>{t('noPayments')}</p>
        )}
      </section>
    </>
  );
}
