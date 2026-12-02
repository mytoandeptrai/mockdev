'use client';

import type * as React from 'react';

import { Logo } from '@/components/common/logo';
import { NavMain } from '@/components/common/nav-main';
import { Sidebar, SidebarContent, SidebarHeader, SidebarRail, useSidebar } from '@/components/ui/sidebar';
import { ROUTES } from '@/constants/routes';
import { useNavData } from '@/hooks/use-nav-data';
import { Link } from '@/i18n/navigation';

export function AppSidebar({
  isAdmin = false,
  ...props
}: React.ComponentProps<typeof Sidebar> & { isAdmin?: boolean }) {
  const { state } = useSidebar();
  const groups = useNavData(isAdmin);

  return (
    <Sidebar collapsible='icon' {...props}>
      <SidebarHeader className='h-16 justify-center border-b px-3'>
        <Link href={ROUTES.HOME}>
          <Logo compact={state === 'collapsed'} />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={groups} />
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
