import { CheckCircle2 } from 'lucide-react';
import { Suspense } from 'react';

import { HeaderLocaleSwitcher, Logo } from '@/components/common';
import { useTranslationsServer } from '@/hooks/use-translations-server';

/** Shell of the login and register pages: product pitch on the left (desktop only), the form on the right. */
export async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await useTranslationsServer('auth.pitch');

  return (
    <div className='grid min-h-svh lg:grid-cols-2'>
      <aside className='bg-brand text-primary-foreground relative hidden flex-col justify-between overflow-hidden p-10 lg:flex'>
        <div className='bg-dots absolute inset-0 opacity-60' aria-hidden />
        <Logo className='[&>span:first-child]:text-primary relative [&>span:first-child]:bg-white [&>span:first-child]:bg-none' />
        <div className='relative max-w-md space-y-8'>
          <h2 className='text-4xl leading-tight font-bold'>{t('title')}</h2>
          <ul className='space-y-3'>
            {(['questions', 'cv', 'interview', 'feedback'] as const).map((key) => (
              <li key={key} className='flex items-start gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm backdrop-blur'>
                <CheckCircle2 className='mt-0.5 size-4 shrink-0' aria-hidden />
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className='relative text-xs opacity-70'>{t('footer')}</p>
      </aside>
      <main className='bg-card flex flex-col p-6 md:p-10'>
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
