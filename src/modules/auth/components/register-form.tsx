'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader, MailCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  AUTH_ERROR_CODES,
  createRegisterSchema,
  PASSWORD_MIN_LENGTH,
  type RegisterFormData,
  useRegisterMutation,
} from '@/api/auth';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link, useRouter } from '@/i18n/navigation';
import type { IApiError } from '@/types/type';
import { GoogleButton } from './google-button';
import { PasswordInput } from './password-input';

export function RegisterForm() {
  const { mutateAsync: register, isPending } = useRegisterMutation();
  const { t } = useTranslations('auth');
  const { t: tValidation } = useTranslations('validation');
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createRegisterSchema({
        invalidEmail: tValidation('invalidEmail'),
        nameRequired: tValidation('nameRequired'),
        passwordTooShort: tValidation('passwordTooShort', { min: PASSWORD_MIN_LENGTH }),
        passwordMismatch: tValidation('passwordMismatch'),
      }),
    [tValidation]
  );

  const form = useForm<RegisterFormData>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });

  const handleRegister = async ({ fullName, email, password }: RegisterFormData) => {
    setError(null);

    try {
      const { needsEmailConfirmation } = await register({ fullName, email, password });

      if (needsEmailConfirmation) {
        setConfirmationEmail(email);

        return;
      }

      router.replace(ROUTES.HOME);
      router.refresh();
    } catch (cause) {
      const code = ((cause as IApiError).details as { code?: string } | undefined)?.code;

      if (code === AUTH_ERROR_CODES.EMAIL_TAKEN) setError(t('emailTaken'));
      else if (code === AUTH_ERROR_CODES.WEAK_PASSWORD) setError(t('weakPassword'));
      else if (code === 'over_email_send_rate_limit') setError(t('rateLimited'));
      else setError(t('registerFailed'));
    }
  };

  if (confirmationEmail) {
    return (
      <div className='flex flex-col items-center gap-4 text-center'>
        <span className='bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full'>
          <MailCheck className='size-7' aria-hidden />
        </span>
        <h1 className='text-2xl font-bold'>{t('checkEmailTitle')}</h1>
        <p className='text-muted-foreground text-sm'>{t('checkEmailDescription', { email: confirmationEmail })}</p>
        <Button asChild className='h-11 w-full'>
          <Link href={ROUTES.LOGIN}>{t('backToSignIn')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='space-y-1'>
        <h1 className='text-2xl font-bold'>{t('registerTitle')}</h1>
        <p className='text-muted-foreground text-sm'>{t('registerHint')}</p>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleRegister)} className='flex flex-col gap-4' noValidate>
          <FormField
            control={form.control}
            name='fullName'
            render={({ field }) => (
              <FormItem className='grid gap-2'>
                <FormLabel>{t('fullName')}</FormLabel>
                <FormControl>
                  <Input autoComplete='name' placeholder={t('fullNamePlaceholder')} className='h-11' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
                  <PasswordInput
                    autoComplete='new-password'
                    placeholder={t('newPasswordPlaceholder', { min: PASSWORD_MIN_LENGTH })}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='confirmPassword'
            render={({ field }) => (
              <FormItem className='grid gap-2'>
                <FormLabel>{t('confirmPassword')}</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete='new-password' placeholder={t('confirmPasswordPlaceholder')} {...field} />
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
                {t('creatingAccount')}
              </>
            ) : (
              t('createAccount')
            )}
          </Button>
        </form>
      </Form>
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
      <p className='text-muted-foreground text-center text-sm'>
        {t('haveAccount')}{' '}
        <Link href={ROUTES.LOGIN} className='text-primary font-medium hover:underline'>
          {t('signIn')}
        </Link>
      </p>
    </div>
  );
}
