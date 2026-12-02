import { Suspense } from 'react';

import { HeaderLocaleSwitcher } from '@/components/common';
import { Logo } from '@/components/common/logo';
import { QUESTION_CATEGORIES } from '@/api/questions/type';
import { ROUTES } from '@/constants/routes';
import { LEGAL_PAGE_ROUTES, LEGAL_PAGES } from '@/modules/legal/types';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { Link } from '@/i18n/navigation';

export async function SiteFooter() {
  const { t } = await useTranslationsServer('marketing');
  const { t: tQuestions } = await useTranslationsServer('questions.category');
  const linkClass = 'text-muted-foreground hover:text-foreground';

  return (
    <footer className='border-t'>
      <div className='mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 lg:grid-cols-5'>
        <div className='space-y-3'>
          <Logo />
          <p className='text-muted-foreground'>{t('footer.tagline')}</p>
          <Suspense>
            <HeaderLocaleSwitcher />
          </Suspense>
        </div>
        <nav aria-label={t('footer.product')} className='space-y-2'>
          <p className='font-semibold'>{t('footer.product')}</p>
          <ul className='space-y-2'>
            <li>
              <Link href={ROUTES.QUESTIONS} className={linkClass}>
                {t('nav.questions')}
              </Link>
            </li>
            <li>
              <Link href={ROUTES.PRICING} className={linkClass}>
                {t('nav.pricing')}
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label={t('nav.questions')} className='space-y-2'>
          <p className='font-semibold'>{t('nav.questions')}</p>
          <ul className='space-y-2'>
            {QUESTION_CATEGORIES.map((category) => (
              <li key={category}>
                <Link href={{ pathname: ROUTES.QUESTIONS, query: { category } }} className={linkClass}>
                  {tQuestions(category)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t('footer.account')} className='space-y-2'>
          <p className='font-semibold'>{t('footer.account')}</p>
          <ul className='space-y-2'>
            <li>
              <Link href={ROUTES.LOGIN} className={linkClass}>
                {t('nav.signIn')}
              </Link>
            </li>
            <li>
              <Link href={ROUTES.REGISTER} className={linkClass}>
                {t('footer.register')}
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label={t('legal.title')} className='space-y-2'>
          <p className='font-semibold'>{t('legal.title')}</p>
          <ul className='space-y-2'>
            {LEGAL_PAGES.map((page) => (
              <li key={page}>
                <Link href={LEGAL_PAGE_ROUTES[page]} className={linkClass}>
                  {t(`legal.${page}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className='text-muted-foreground border-t px-4 py-4 text-center text-xs'>
        {t('footer.rights', { year: new Date().getFullYear() })}
      </p>
    </footer>
  );
}
