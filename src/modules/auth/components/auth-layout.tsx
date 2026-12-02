import { CheckCircle2 } from 'lucide-react';
import { Suspense } from 'react';

import { HeaderLocaleSwitcher, Logo } from '@/components/common';
import { useTranslationsServer } from '@/hooks/use-translations-server';

/** Shell of the login and register pages: product pitch on the left (desktop only), the form on the right. */
export async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await useTranslationsServer('auth.pitch');

  return (
    <div className='grid min-h-svh lg:grid-cols-2'>
      <aside className='bg-primary text-primary-foreground hidden flex-col justify-between p-10 lg:flex'>
        <Logo className='[&>span:first-child]:bg-primary-foreground [&>span:first-child]:text-primary' />
        <div className='max-w-md space-y-6'>
          <h2 className='text-3xl leading-tight font-bold'>{t('title')}</h2>
          <ul className='space-y-3 text-sm'>
            {(['questions', 'cv', 'interview', 'feedback'] as const).map((key) => (
              <li key={key} className='flex items-start gap-3'>
                <CheckCircle2 className='mt-0.5 size-4 shrink-0' aria-hidden />
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className='text-xs opacity-70'>{t('footer')}</p>
      </aside>
      <main className='flex flex-col p-6 md:p-10'>
        <div className='flex items-center justify-between lg:justify-end'>
          <Logo className='lg:hidden' />
          <Suspense>
            <HeaderLocaleSwitcher />
          </Suspense>
        </div>
        <div className='flex flex-1 items-center justify-center py-8'>
          <div className='w-full max-w-sm'>{children}</div>
        </div>
      </main>
    </div>
  );
}
