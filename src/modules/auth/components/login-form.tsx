'use client';

import { useEffect, useState } from 'react';

import { OAUTH_ERROR, OAUTH_ERROR_PARAM, ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';
import { GoogleButton } from './google-button';

/** Sign in or sign up: Google is the only way in, so one button serves both. */
export function LoginForm() {
  const { t } = useTranslations('auth');
  const [error, setError] = useState<string | null>(null);

  // Google sign-in ends outside this page: it sends the visitor back here with the reason when it fails.
  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get(OAUTH_ERROR_PARAM);

    if (reason === OAUTH_ERROR.BLOCKED) setError(t('accountBlocked'));
    else if (reason === OAUTH_ERROR.FAILED) setError(t('googleFailed'));
  }, [t]);

  return (
    <div className='flex flex-col gap-6'>
      <div className='space-y-1'>
        <h1 className='text-2xl font-bold'>{t('welcome')}</h1>
        <p className='text-muted-foreground text-sm'>{t('googleHint')}</p>
      </div>
      {error && (
        <div role='alert' className='bg-destructive/10 text-destructive rounded-md p-3 text-center text-sm'>
          {error}
        </div>
      )}
      <GoogleButton />
      <p className='text-muted-foreground text-center text-xs'>
        {t('agreePrefix')}{' '}
        <Link href={ROUTES.TERMS} target='_blank' className='underline underline-offset-2'>
          {t('agreeTerms')}
        </Link>{' '}
        {t('agreeAnd')}{' '}
        <Link href={ROUTES.PRIVACY} target='_blank' className='underline underline-offset-2'>
          {t('agreePrivacy')}
        </Link>
        .
      </p>
    </div>
  );
}
