import { Suspense } from 'react';

import { AppSidebar, HeaderLocaleSwitcher, NavUser } from '@/components/common';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { ROUTES } from '@/constants/routes';
import { redirect } from '@/i18n/navigation';
import { getCurrentProfile } from '@/lib/server/auth';
import type { LayoutProps } from '@/types/type';

export default async function AppLayout({ children, params }: LayoutProps<{ locale: string }>) {
  const { locale } = await params;
  const profile = await getCurrentProfile();

  // The proxy already guards these routes; this covers a session that ended in between.
  if (!profile) return redirect({ href: ROUTES.LOGIN, locale });

  const isAdmin = profile.role === 'ADMIN';

  return (
    <SidebarProvider>
      <AppSidebar isAdmin={isAdmin} />
      <SidebarInset>
        <header className='bg-background/80 sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4 backdrop-blur'>
          <div className='flex items-center gap-2'>
            <SidebarTrigger className='-ml-1' />
            <Separator orientation='vertical' className='mr-2 h-4' />
          </div>
          <div className='flex items-center gap-2'>
            <Suspense>
              <HeaderLocaleSwitcher />
            </Suspense>
            <NavUser user={{ name: profile.fullName || profile.email, email: profile.email, isAdmin }} />
          </div>
        </header>
        <div className='mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-8'>{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
