import type { Locale } from '@/i18n/routing';
import enAdmin from './en/admin.json';
import enAuth from './en/auth.json';
import enBilling from './en/billing.json';
import enCommon from './en/common.json';
import enHome from './en/home.json';
import enInterview from './en/interview.json';
import enLangName from './en/langName.json';
import enMarketing from './en/marketing.json';
import enMessages from './en/messages.json';
import enNav from './en/nav.json';
import enQuestions from './en/questions.json';
import enSaved from './en/saved.json';
import enValidation from './en/validation.json';
import viAdmin from './vi/admin.json';
import viAuth from './vi/auth.json';
import viBilling from './vi/billing.json';
import viCommon from './vi/common.json';
import viHome from './vi/home.json';
import viInterview from './vi/interview.json';
import viLangName from './vi/langName.json';
import viMarketing from './vi/marketing.json';
import viMessages from './vi/messages.json';
import viNav from './vi/nav.json';
import viQuestions from './vi/questions.json';
import viSaved from './vi/saved.json';
import viValidation from './vi/validation.json';

/**
 * Every message of every locale. Adding a locale or a namespace:
 *  1. create `src/messages/<locale>/<namespace>.json`
 *  2. import it here and register it below
 *  3. add the locale to `LOCALES` in `src/i18n/routing.ts`
 *
 * The compile-time check at the bottom makes the build fail when a locale does not
 * have exactly the same keys as English.
 */
export const messages = {
  en: {
    admin: enAdmin,
    auth: enAuth,
    billing: enBilling,
    common: enCommon,
    home: enHome,
    interview: enInterview,
    langName: enLangName,
    marketing: enMarketing,
    messages: enMessages,
    nav: enNav,
    questions: enQuestions,
    saved: enSaved,
    validation: enValidation,
  },
  vi: {
    admin: viAdmin,
    auth: viAuth,
    billing: viBilling,
    common: viCommon,
    home: viHome,
    interview: viInterview,
    langName: viLangName,
    marketing: viMarketing,
    messages: viMessages,
    nav: viNav,
    questions: viQuestions,
    saved: viSaved,
    validation: viValidation,
  },
} as const satisfies Record<Locale, unknown>;

/** Namespaces registered above. */
export const NAMESPACES = Object.keys(messages.en) as (keyof typeof messages.en)[];

/* -------------------------------------------------------------------------- */
/*                 Compile-time check: all locales share the same keys         */
/* -------------------------------------------------------------------------- */

type Paths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

type Reference = Paths<(typeof messages)['en']>;

type CheckLocale<L extends Locale> = [
  Exclude<Reference, Paths<(typeof messages)[L]>>,
  Exclude<Paths<(typeof messages)[L]>, Reference>,
] extends [never, never]
  ? true
  : {
      error: `Locale "${L}" must have exactly the same keys as "en"`;
      missing: Exclude<Reference, Paths<(typeof messages)[L]>>;
      extra: Exclude<Paths<(typeof messages)[L]>, Reference>;
    };

type Parity = { [L in Locale]: CheckLocale<L> };

/** If this line has a type error, read `missing` / `extra` in the message: those keys differ from English. */
export const localeParity: { [L in Locale]: true } = {} as Parity;
