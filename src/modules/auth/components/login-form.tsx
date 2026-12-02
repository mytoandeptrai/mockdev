'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

import { AUTH_ERROR_CODES, createLoginSchema, type LoginFormData, useLoginMutation } from '@/api/auth';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { NEXT_PARAM, OAUTH_ERROR, OAUTH_ERROR_PARAM, ROUTES, safeNextPath } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link, useRouter } from '@/i18n/navigation';
import type { IApiError } from '@/types/type';
import { GoogleButton } from './google-button';
import { PasswordInput } from './password-input';

export function LoginForm() {
  const { mutateAsync: login, isPending } = useLoginMutation();
  const { t } = useTranslations('auth');
  const { t: tValidation } = useTranslations('validation');
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  // Google sign-in ends outside this form: it sends the visitor back here with the reason when it fails.
  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get(OAUTH_ERROR_PARAM);

    if (reason === OAUTH_ERROR.BLOCKED) setError(t('accountBlocked'));
    else if (reason === OAUTH_ERROR.FAILED) setError(t('googleFailed'));
  }, [t]);

  const schema = useMemo(
    () =>
      createLoginSchema({
        invalidEmail: tValidation('invalidEmail'),
        passwordRequired: tValidation('passwordRequired'),
      }),
    [tValidation]
  );

  const form = useForm<LoginFormData>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  const handleLogin = async (data: LoginFormData) => {
    setError(null);

    try {
      await login(data);
      router.replace(safeNextPath(new URLSearchParams(window.location.search).get(NEXT_PARAM)) ?? ROUTES.HOME);
      router.refresh();
    } catch (cause) {
      const code = ((cause as IApiError).details as { code?: string } | undefined)?.code;

      const messages: Record<string, string> = {
        [AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED]: t('emailNotConfirmed'),
        [AUTH_ERROR_CODES.ACCOUNT_BLOCKED]: t('accountBlocked'),
      };

      setError(messages[code ?? ''] ?? t('invalidCredentials'));
    }
  };

  return (
    <div className='flex flex-col gap-6'>
      <div className='space-y-1'>
        <h1 className='text-2xl font-bold'>{t('welcomeBack')}</h1>
        <p className='text-muted-foreground text-sm'>{t('credentialsHint')}</p>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleLogin)} className='flex flex-col gap-4' noValidate>
          <FormField
            control={form.control}
            name='email'
            render={({ field }) => (
              <FormItem className='grid gap-2'>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input
                    type='email'
                    autoComplete='email'
                    placeholder={t('emailPlaceholder')}
                    className='h-11'
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='password'
            render={({ field }) => (
              <FormItem className='grid gap-2'>
                <FormLabel>{t('password')}</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete='current-password' placeholder={t('passwordPlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {error && (
            <div role='alert' className='bg-destructive/10 text-destructive rounded-md p-3 text-center text-sm'>
              {error}
            </div>
          )}
          <Button type='submit' className='mt-2 h-11 w-full' disabled={isPending}>
            {isPending ? (
              <>
                <Loader className='size-4 animate-spin' />
                {t('signingIn')}
              </>
            ) : (
              t('signIn')
            )}
          </Button>
        </form>
      </Form>
      <GoogleButton />
      <p className='text-muted-foreground text-center text-sm'>
        {t('noAccount')}{' '}
        <Link href={ROUTES.REGISTER} className='text-primary font-medium hover:underline'>
          {t('createAccount')}
        </Link>
      </p>
    </div>
  );
}
