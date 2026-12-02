'use client';

import { ChevronLeft, ChevronRight, UserCog } from 'lucide-react';
import { useState } from 'react';

import { type TUserRole, USER_ROLES, USER_STATES, useAdminUsersQuery } from '@/api/admin-users';
import { useAdminPlansQuery } from '@/api/billing';
import { PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { buildRoute, ROUTES } from '@/constants/routes';
import { useDebounce, useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';
import { UserActions } from './components/user-actions';
import { UserBadges } from './components/user-badges';

const PAGE_SIZE = 10;
const ALL = 'ALL';

type UserState = (typeof USER_STATES)[number];

/** Admin list of every account: find a user, see their role and plan, and manage them from the row menu. */
export default function AdminUsersPage({ currentUserId }: { currentUserId: string }) {
  const { t, locale } = useTranslations('admin.users');
  const { t: tBilling } = useTranslations('billing');
  const { t: tCommon } = useTranslations('common');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<TUserRole | undefined>();
  const [state, setState] = useState<UserState | undefined>();
  const [planId, setPlanId] = useState<string | undefined>();
  const debouncedSearch = useDebounce(search, 300);
  const { data: plans } = useAdminPlansQuery();
  const { data, isError } = useAdminUsersQuery({
    page,
    pageSize: PAGE_SIZE,
    search: debouncedSearch,
    role,
    state,
    planId,
  });
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  const filter = <T extends string>(
    label: string,
    value: T | undefined,
    options: { value: T; label: string }[],
    onChange: (value: T | undefined) => void
  ) => (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => {
        onChange(next === ALL ? undefined : (next as T));
        setPage(1);
      }}
    >
      <SelectTrigger className='w-40' aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{label}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <>
      <PageHeader icon={UserCog} title={t('title')} description={t('subtitle')} />
      <div className='flex flex-wrap items-center gap-2'>
        <Input
          className='w-full sm:max-w-xs'
          value={search}
          placeholder={t('search')}
          aria-label={t('search')}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        {filter(
          t('allRoles'),
          role,
          USER_ROLES.map((value) => ({ value, label: t(`role.${value}`) })),
          setRole
        )}
        {filter(
          t('allPlans'),
          planId,
          (plans ?? []).map((plan) => ({ value: plan.id, label: plan.name })),
          setPlanId
        )}
        {filter(
          t('allStates'),
          state,
          USER_STATES.map((value) => ({ value, label: t(`state.${value}`) })),
          setState
        )}
      </div>
      {isError ? <p className='text-destructive text-sm'>{t('loadError')}</p> : null}
      <p className='text-muted-foreground text-sm' aria-live='polite'>
        {data ? t('total', { count: data.total }) : null}
      </p>
      <div className='overflow-x-auto rounded-xl border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('user')}</TableHead>
              <TableHead>{t('roleLabel')}</TableHead>
              <TableHead>{t('plan')}</TableHead>
              <TableHead className='text-right'>{t('interviews')}</TableHead>
              <TableHead>{t('joined')}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.items ?? []).map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <Link
                    href={buildRoute(ROUTES.ADMIN_USER, { userId: user.id })}
                    className='block max-w-64 truncate font-medium underline-offset-4 hover:underline'
                  >
                    {user.fullName ?? user.email}
                  </Link>
                  {user.fullName ? (
                    <p className='text-muted-foreground max-w-64 truncate text-xs'>{user.email}</p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <UserBadges user={user} />
                </TableCell>
                <TableCell>
                  <p className='font-medium'>
                    {user.plan.name}
                    {user.plan.cycle ? ` · ${tBilling(`cycle.${user.plan.cycle}`)}` : ''}
                  </p>
                  {user.plan.expiresAt ? (
                    <p className='text-muted-foreground text-xs'>
                      {t('until', { date: dateFormat.format(new Date(user.plan.expiresAt)) })}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell className='text-right tabular-nums'>{user.interviewCount}</TableCell>
                <TableCell>{dateFormat.format(new Date(user.createdAt))}</TableCell>
                <TableCell className='text-right'>
                  <UserActions user={user} isSelf={user.id === currentUserId} />
                </TableCell>
              </TableRow>
            ))}
            {data && !data.items.length ? (
              <TableRow>
                <TableCell colSpan={6} className='text-muted-foreground h-24 text-center'>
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
            aria-label={t('previousPage')}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <span className='text-muted-foreground text-sm'>{t('page', { page, total: totalPages })}</span>
          <Button
            size='icon'
            variant='outline'
            disabled={page >= totalPages}
            aria-label={t('nextPage')}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      ) : null}
    </>
  );
}
