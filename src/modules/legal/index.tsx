import { Markdown } from '@/components/common/markdown';
import { JsonLd } from '@/components/seo/json-ld';
import { ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { Link } from '@/i18n/navigation';
import { breadcrumbJsonLd, getAbsoluteUrl } from '@/lib/seo';
import { getLegalDocument } from './content';
import { LEGAL_PAGE_ROUTES, LEGAL_PAGES, LEGAL_UPDATED_AT, type LegalPage } from './types';

/** One policy or contact page, with links to the others. */
export default async function LegalPageView({ page }: { page: LegalPage }) {
  const { t, locale } = await useTranslationsServer('marketing');
  const document = getLegalDocument(locale, page);

  return (
    <article className='mx-auto w-full max-w-3xl space-y-8'>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t('questions.home'), url: getAbsoluteUrl(locale) },
          { name: document.title, url: getAbsoluteUrl(locale, LEGAL_PAGE_ROUTES[page]) },
        ])}
      />
      <header className='space-y-2'>
        <h1 className='text-3xl font-bold tracking-tight text-balance md:text-4xl'>{document.title}</h1>
        <p className='text-muted-foreground text-sm'>
          <time dateTime={LEGAL_UPDATED_AT}>
            {t('legal.updated', {
              date: new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
                new Date(LEGAL_UPDATED_AT)
              ),
            })}
          </time>
        </p>
      </header>
      <Markdown className='text-base [&_h2]:mt-8 [&_h2]:text-xl'>{document.body}</Markdown>
      <nav aria-label={t('legal.title')} className='border-t pt-6'>
        <ul className='flex flex-wrap gap-x-5 gap-y-2 text-sm'>
          {LEGAL_PAGES.filter((item) => item !== page).map((item) => (
            <li key={item}>
              <Link
                href={LEGAL_PAGE_ROUTES[item]}
                className='text-muted-foreground hover:text-foreground underline underline-offset-4'
              >
                {t(`legal.${item}`)}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={ROUTES.LANDING}
              className='text-muted-foreground hover:text-foreground underline underline-offset-4'
            >
              {t('questions.home')}
            </Link>
          </li>
        </ul>
      </nav>
    </article>
  );
}
