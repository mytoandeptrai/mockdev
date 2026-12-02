'use client';

import { Icons } from '@/assets/icons';
import { Button } from '@/components/ui/button';
import { useTranslations } from '@/hooks';

/** Google sign-in is not wired yet: the button is shown, disabled, so users know it is planned. */
export function GoogleButton() {
  const { t } = useTranslations('auth');

  return (
    <div className='space-y-4'>
      <div className='flex items-center gap-3'>
        <span className='bg-border h-px flex-1' />
        <span className='text-muted-foreground text-xs uppercase'>{t('or')}</span>
        <span className='bg-border h-px flex-1' />
      </div>
      <Button type='button' variant='outline' className='h-11 w-full' disabled aria-disabled>
        <Icons.google className='size-4' aria-hidden />
        {t('googleComingSoon')}
      </Button>
    </div>
  );
}
