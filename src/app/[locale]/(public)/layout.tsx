import { setRequestLocale } from 'next-intl/server';

import { SiteFooter } from '@/modules/marketing/components/site-footer';
import { SiteHeader } from '@/modules/marketing/components/site-header';
import type { LayoutProps } from '@/types/type';

/** Shell of the pages anyone can read: landing, pricing and the question pages. */
export default async function PublicLayout({ children, params }: LayoutProps<{ locale: string }>) {
  const { locale } = await params;

  // Lets these pages be prerendered: without it next-intl reads the locale from the request headers.
  setRequestLocale(locale);

  return (
    <div className='flex min-h-svh flex-col'>
      <SiteHeader />
      <main className='mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-10 md:gap-24'>{children}</main>
      <SiteFooter />
    </div>
  );
}
