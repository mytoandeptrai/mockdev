import { Check } from 'lucide-react';

import { JsonLd } from '@/components/seo/json-ld';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { siteConfig } from '@/config/site';
import { ROUTES } from '@/constants/routes';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { Link } from '@/i18n/navigation';
import { breadcrumbJsonLd, getAbsoluteUrl, softwareApplicationJsonLd } from '@/lib/seo';
import { formatVnd } from '@/modules/pricing/format';
import { Faq } from './components/faq';
import { getPublicPlans } from './data';

const FAQ = ['renew', 'unused', 'upgrade', 'pay'] as const;

/** Public plan comparison. Buying happens in the app, after signing up. */
export default async function PublicPricingPage() {
  const { t, locale } = await useTranslationsServer('marketing');
  const { t: tPlan } = await useTranslationsServer('billing.plan');
  const plans = await getPublicPlans();
  // The first paid plan is the one most people need.
  const popularId = plans.find((plan) => !plan.isDefault)?.id;

  return (
    <>
      <JsonLd
        data={softwareApplicationJsonLd({
          locale,
          name: siteConfig.name,
          description: t('seo.pricingDescription'),
          offers: plans.map((plan) => ({ name: plan.name, price: plan.priceMonthly || plan.priceYearly })),
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t('questions.home'), url: getAbsoluteUrl(locale) },
          { name: t('nav.pricing'), url: getAbsoluteUrl(locale, ROUTES.PRICING) },
        ])}
      />
      <section className='mx-auto max-w-2xl space-y-3 pt-6 text-center'>
        <h1 className='text-3xl font-bold tracking-tight text-balance md:text-5xl'>{t('pricing.title')}</h1>
        <p className='text-muted-foreground text-balance'>{t('pricing.subtitle')}</p>
      </section>

      <ul className='grid gap-4 md:grid-cols-3'>
        {plans.map((plan) => (
          <li
            key={plan.id}
            className={`bg-card flex flex-col gap-4 rounded-xl border p-6 ${plan.id === popularId ? 'border-primary ring-primary/20 ring-2' : ''}`}
          >
            <div className='space-y-1'>
              <div className='flex items-center justify-between gap-2'>
                <h2 className='text-lg font-semibold'>{plan.name}</h2>
                {plan.id === popularId ? <Badge>{t('pricing.popular')}</Badge> : null}
              </div>
              {plan.description ? <p className='text-muted-foreground text-sm'>{plan.description}</p> : null}
            </div>
            <div>
              <p className='flex items-baseline gap-1.5'>
                <span className='text-3xl font-bold'>
                  {plan.isDefault ? tPlan('free') : formatVnd(plan.priceMonthly || plan.priceYearly)}
                </span>
                <span className='text-muted-foreground text-sm'>
                  {plan.isDefault
                    ? tPlan('forever')
                    : t(plan.priceMonthly > 0 ? 'pricing.perMonth' : 'pricing.perYear')}
                </span>
              </p>
              {!plan.isDefault && plan.priceMonthly > 0 && plan.priceYearly > 0 ? (
                <p className='text-muted-foreground text-sm'>
                  {t('pricing.yearly', { price: formatVnd(plan.priceYearly) })}
                </p>
              ) : null}
            </div>
            <ul className='flex-1 space-y-2 text-sm'>
              {[
                tPlan('interviews', { count: plan.interviewsPerPeriod }),
                tPlan('cv', { count: plan.cvPerPeriod }),
                plan.interviewsPerDay === null
                  ? tPlan('noDayLimit')
                  : tPlan('perDay', { count: plan.interviewsPerDay }),
                tPlan('everything'),
              ].map((feature) => (
                <li key={feature} className='flex items-start gap-2'>
                  <Check className='mt-0.5 size-4 shrink-0' aria-hidden />
                  {feature}
                </li>
              ))}
            </ul>
            <Button variant={plan.id === popularId ? 'default' : 'outline'} asChild>
              <Link href={ROUTES.REGISTER}>
                {plan.isDefault ? t('pricing.startFree') : t('pricing.choose', { name: plan.name })}
              </Link>
            </Button>
          </li>
        ))}
      </ul>
      <p className='text-muted-foreground text-center text-sm'>{t('pricing.note')}</p>

      <Faq
        title={t('pricing.faq.title')}
        items={FAQ.map((key) => ({
          question: t(`pricing.faq.items.${key}.question`),
          answer: t(`pricing.faq.items.${key}.answer`),
        }))}
      />
    </>
  );
}
