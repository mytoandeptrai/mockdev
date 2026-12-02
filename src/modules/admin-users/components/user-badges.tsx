'use client';

import type { IAdminUser } from '@/api/admin-users';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from '@/hooks';

/** Role, plus a "Blocked" marker when the account is blocked. */
export function UserBadges({ user }: { user: Pick<IAdminUser, 'role' | 'blockedAt'> }) {
  const { t } = useTranslations('admin.users');

  return (
    <div className='flex flex-wrap gap-1.5'>
      <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>{t(`role.${user.role}`)}</Badge>
      {user.blockedAt ? <Badge variant='destructive'>{t('state.BLOCKED')}</Badge> : null}
    </div>
  );
}
