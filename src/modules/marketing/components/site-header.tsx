import { Suspense } from 'react';

import { HeaderLocaleSwitcher } from '@/components/common';
import { Logo } from '@/components/common/logo';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { Link } from '@/i18n/navigation';

/** Header of the public pages. It never reads the session, so those pages stay prerendered. */
export async function SiteHeader() {
  const { t } = await useTranslationsServer('marketing.nav');

  return (
    <header className='bg-background/80 sticky top-0 z-20 border-b backdrop-blur'>
      <div className='mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4'>
        <div className='flex items-center gap-6'>
          <Link href={ROUTES.LANDING} aria-label='StaffMock'>
            <Logo />
          </Link>
          <nav aria-label={t('main')} className='hidden items-center gap-5 text-sm md:flex'>
            <Link href={ROUTES.QUESTIONS} className='text-muted-foreground hover:text-foreground'>
              {t('questions')}
            </Link>
            <Link href={ROUTES.PRICING} className='text-muted-foreground hover:text-foreground'>
              {t('pricing')}
            </Link>
          </nav>
        </div>
        <div className='flex items-center gap-2'>
          <div className='hidden sm:block'>
            <Suspense>
              <HeaderLocaleSwitcher />
            </Suspense>
          </div>
          <Button variant='ghost' asChild className='hidden sm:inline-flex'>
            <Link href={ROUTES.LOGIN}>{t('signIn')}</Link>
          </Button>
          <Button asChild>
            <Link href={ROUTES.REGISTER}>{t('start')}</Link>
          </Button>
        </div>
      </div>
      <nav aria-label={t('main')} className='flex items-center gap-5 border-t px-4 py-2 text-sm md:hidden'>
        <Link href={ROUTES.QUESTIONS}>{t('questions')}</Link>
        <Link href={ROUTES.PRICING}>{t('pricing')}</Link>
        <Link href={ROUTES.LOGIN} className='ml-auto sm:hidden'>
          {t('signIn')}
        </Link>
      </nav>
    </header>
  );
}
