'use client';

import { ChevronDown, LogOut } from 'lucide-react';

import { useLogoutMutation } from '@/api/auth';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { useRouter } from '@/i18n/navigation';

const initials = (name: string) =>
  name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export function NavUser({ user }: { user: { name: string; email: string; isAdmin?: boolean } }) {
  const { t } = useTranslations('auth');
  const router = useRouter();
  const { mutate: logout } = useLogoutMutation();
  const signOut = () =>
    logout(undefined, {
      onSuccess: () => {
        router.replace(ROUTES.LOGIN);
        router.refresh();
      },
    });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' className='h-10 gap-2 px-2' aria-label={t('accountMenu')}>
          <Avatar className='size-8'>
            <AvatarFallback className='bg-primary/10 text-primary text-xs font-semibold'>
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <span className='hidden max-w-40 truncate text-sm font-medium sm:inline'>{user.name}</span>
          <ChevronDown className='size-4' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className='min-w-56 rounded-lg' align='end' sideOffset={4}>
        <DropdownMenuLabel className='font-normal'>
          <div className='grid text-sm leading-tight'>
            <span className='flex items-center gap-2 truncate font-semibold'>
              {user.name}
              {user.isAdmin ? <Badge variant='secondary'>{t('adminBadge')}</Badge> : null}
            </span>
            <span className='text-muted-foreground truncate text-xs'>{user.email}</span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={signOut}>
          <LogOut />
          {t('logOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
