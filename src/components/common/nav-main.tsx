'use client';

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { ROUTES } from '@/constants/routes';
import type { INavGroup } from '@/hooks/use-nav-data';
import { Link, usePathname } from '@/i18n/navigation';

const isActive = (pathname: string, url: string) =>
  url === ROUTES.HOME ? pathname === url : pathname === url || pathname.startsWith(`${url}/`);

export function NavMain({ groups }: { groups: INavGroup[] }) {
  const pathname = usePathname();

  return (
    <>
      {groups.map((group, index) => (
        <SidebarGroup key={group.label ?? index}>
          {group.label ? <SidebarGroupLabel>{group.label}</SidebarGroupLabel> : null}
          <SidebarMenu>
            {group.items.map((item) => (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  asChild
                  tooltip={item.title}
                  isActive={isActive(pathname, item.url)}
                  className='h-10 data-[active=true]:font-semibold'
                >
                  <Link href={item.url}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  );
}
