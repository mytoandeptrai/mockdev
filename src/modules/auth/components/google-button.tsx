'use client';

import { useLocale } from 'next-intl';

import { Icons } from '@/assets/icons';
import { Button } from '@/components/ui/button';
import { NEXT_PARAM, ROUTES, safeNextPath } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { getPathname } from '@/i18n/navigation';

const GOOGLE_SIGN_IN = '/api/auth/google';

/** Sign in or sign up with Google. Leaves the site, then comes back to the page the visitor was heading to. */
export function GoogleButton() {
  const { t } = useTranslations('auth');
  const locale = useLocale();

  const handleClick = () => {
    const next = safeNextPath(new URLSearchParams(window.location.search).get(NEXT_PARAM)) ?? ROUTES.HOME;
    const params = new URLSearchParams({ [NEXT_PARAM]: getPathname({ href: next, locale }) });

    window.location.assign(`${GOOGLE_SIGN_IN}?${params}`);
  };

  return (
    <div className='space-y-4'>
      <div className='flex items-center gap-3'>
        <span className='bg-border h-px flex-1' />
        <span className='text-muted-foreground text-xs uppercase'>{t('or')}</span>
        <span className='bg-border h-px flex-1' />
      </div>
      <Button type='button' variant='outline' className='h-11 w-full' onClick={handleClick}>
        <Icons.google className='size-4' aria-hidden />
        {t('continueWithGoogle')}
      </Button>
    </div>
  );
}
