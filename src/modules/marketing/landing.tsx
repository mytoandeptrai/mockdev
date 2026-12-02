import { ArrowRight, BookOpen, Bookmark, Briefcase, ClipboardCheck, FileText, Mic } from 'lucide-react';

import { QUESTION_CATEGORIES } from '@/api/questions/type';
import { JsonLd } from '@/components/seo/json-ld';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { siteConfig } from '@/config/site';
import { ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { Link } from '@/i18n/navigation';
import { softwareApplicationJsonLd } from '@/lib/seo';
import { Faq } from './components/faq';
import { getPublicPlans, getQuestionCounts, roundDown } from './data';

const FEATURES = [
  { key: 'bank', icon: BookOpen },
  { key: 'cv', icon: FileText },
  { key: 'interview', icon: Mic },
  { key: 'jd', icon: Briefcase },
  { key: 'feedback', icon: ClipboardCheck },
  { key: 'saved', icon: Bookmark },
] as const;
const STEPS = ['one', 'two', 'three'] as const;
const FAQ = ['what', 'free', 'topics', 'voice', 'jd', 'language'] as const;

/** Public home page: what the product does, the question topics, and the way in. */
export default async function LandingPage() {
  const { t, locale } = await useTranslationsServer('marketing');
  const { t: tCategory } = await useTranslationsServer('questions.category');
  const [{ byCategory, total }, plans] = await Promise.all([getQuestionCounts(), getPublicPlans()]);
  const number = new Intl.NumberFormat(locale);
  const stats = [
    { value: total ? `${number.format(roundDown(total))}+` : '1,000+', label: t('stats.questions') },
    { value: String(QUESTION_CATEGORIES.length), label: t('stats.categories') },
    { value: '2', label: t('stats.modes') },
    { value: '2', label: t('stats.languages') },
  ];

  return (
    <>
      <JsonLd
        data={softwareApplicationJsonLd({
          locale,
          name: siteConfig.name,
          description: t('seo.landingDescription', { count: roundDown(total) || 1000 }),
          offers: plans.map((plan) => ({ name: plan.name, price: plan.priceMonthly || plan.priceYearly })),
        })}
      />

      <section className='mx-auto flex max-w-3xl flex-col items-center gap-6 pt-8 text-center md:pt-16'>
        <Badge variant='secondary'>{t('hero.badge')}</Badge>
        <h1 className='text-4xl leading-tight font-bold tracking-tight text-balance md:text-6xl'>{t('hero.title')}</h1>
        <p className='text-muted-foreground max-w-2xl text-lg text-balance'>{t('hero.subtitle')}</p>
        <div className='flex flex-wrap justify-center gap-3'>
          <Button size='lg' asChild>
            <Link href={ROUTES.REGISTER}>
              {t('hero.primary')}
              <ArrowRight className='size-4' aria-hidden />
            </Link>
          </Button>
          <Button size='lg' variant='outline' asChild>
            <Link href={ROUTES.QUESTIONS}>{t('hero.secondary')}</Link>
          </Button>
        </div>
        <p className='text-muted-foreground text-sm'>{t('hero.note')}</p>
      </section>

      <dl className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        {stats.map((stat) => (
          <div key={stat.label} className='surface flex flex-col-reverse gap-1 p-5'>
            <dt className='text-muted-foreground text-sm'>{stat.label}</dt>
            <dd className='text-3xl font-bold tabular-nums'>{stat.value}</dd>
          </div>
        ))}
      </dl>

      <section className='space-y-8'>
        <div className='space-y-2 text-center'>
          <h2 className='text-2xl font-bold md:text-3xl'>{t('features.title')}</h2>
          <p className='text-muted-foreground'>{t('features.subtitle')}</p>
        </div>
        <ul className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {FEATURES.map(({ key, icon: Icon }) => (
            <li key={key} className='surface space-y-3 p-6'>
              <span className='bg-muted flex size-10 items-center justify-center rounded-lg border'>
                <Icon className='size-5' aria-hidden />
              </span>
              <h3 className='font-semibold'>{t(`features.items.${key}.title`)}</h3>
              <p className='text-muted-foreground text-sm leading-relaxed'>{t(`features.items.${key}.description`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className='space-y-8'>
        <h2 className='text-center text-2xl font-bold md:text-3xl'>{t('steps.title')}</h2>
        <ol className='grid gap-4 md:grid-cols-3'>
          {STEPS.map((key, index) => (
            <li key={key} className='surface space-y-2 p-6'>
              <span className='bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-full text-sm font-semibold'>
                {index + 1}
              </span>
              <h3 className='font-semibold'>{t(`steps.items.${key}.title`)}</h3>
              <p className='text-muted-foreground text-sm leading-relaxed'>{t(`steps.items.${key}.description`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className='space-y-8'>
        <div className='space-y-2 text-center'>
          <h2 className='text-2xl font-bold md:text-3xl'>{t('categories.title')}</h2>
          <p className='text-muted-foreground'>{t('categories.subtitle')}</p>
        </div>
        <ul className='grid gap-3 sm:grid-cols-2 lg:grid-cols-5'>
          {QUESTION_CATEGORIES.map((category) => (
            <li key={category}>
              <Link
                href={{ pathname: ROUTES.QUESTIONS, query: { category } }}
                className='surface hover:border-foreground/40 block space-y-1 p-5 transition-colors'
              >
                <h3 className='font-semibold'>{tCategory(category)}</h3>
                {byCategory[category] ? (
                  <p className='text-muted-foreground text-sm'>
                    {t('categories.count', { count: byCategory[category] })}
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
        <p className='text-center'>
          <Link
            href={ROUTES.QUESTIONS}
            className='inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline'
          >
            {t('categories.all')}
            <ArrowRight className='size-4' aria-hidden />
          </Link>
        </p>
      </section>

      <section className='surface flex flex-col items-center gap-3 p-8 text-center'>
        <h2 className='text-2xl font-bold'>{t('pricingTeaser.title')}</h2>
        <p className='text-muted-foreground'>{t('pricingTeaser.subtitle')}</p>
        <Button variant='outline' asChild>
          <Link href={ROUTES.PRICING}>{t('pricingTeaser.cta')}</Link>
        </Button>
      </section>

      <Faq
        title={t('faq.title')}
        items={FAQ.map((key) => ({
          question: t(`faq.items.${key}.question`),
          answer: t(`faq.items.${key}.answer`),
        }))}
      />

      <section className='bg-brand flex flex-col items-center gap-4 rounded-2xl p-10 text-center'>
        <h2 className='text-2xl font-bold md:text-3xl'>{t('cta.title')}</h2>
        <p className='max-w-xl opacity-80'>{t('cta.subtitle')}</p>
        <Button size='lg' variant='secondary' asChild>
          <Link href={ROUTES.REGISTER}>{t('cta.button')}</Link>
        </Button>
      </section>
    </>
  );
}
