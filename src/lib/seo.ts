import type { Metadata } from 'next';

import { OG_IMAGE_SIZE } from '@/constants/const';
import { env, isProductionEnv } from '@/constants/env';
import { useTranslationsServer } from '@/hooks/use-translations-server';
import { DEFAULT_LOCALE, LOCALE_OG, LOCALES, type Locale } from '@/i18n/routing';

/** Path of a route in a locale: the default locale has no prefix (`/health`, `/vi/health`). */
export const getLocalizedPath = (locale: Locale, path = '/'): string => {
  const prefix = locale === DEFAULT_LOCALE ? '' : `/${locale}`;
  const suffix = path === '/' ? '' : path;

  return `${prefix}${suffix}` || '/';
};

export const getAbsoluteUrl = (locale: Locale, path = '/'): string => `${env.APP_URL}${getLocalizedPath(locale, path)}`;

/** `hreflang` map for a route, including `x-default`. Shared by page metadata and the sitemap. */
export const getLanguageAlternates = (path = '/'): Record<string, string> => ({
  ...Object.fromEntries(LOCALES.map((locale) => [locale, getAbsoluteUrl(locale, path)])),
  'x-default': getAbsoluteUrl(DEFAULT_LOCALE, path),
});

/** Non-production environments are never indexed. */
export const getRobots = (noIndex = false): Metadata['robots'] =>
  noIndex || !isProductionEnv
    ? { index: false, follow: false, googleBot: { index: false, follow: false } }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
        },
      };

interface BuildMetadataOptions {
  locale: Locale;
  /** Route without the locale prefix, e.g. `/health`. */
  path?: string;
  /** Page title (the site name is appended by the layout template) or `{ absolute }` to skip the template. */
  title: string | { absolute: string };
  description: string;
  noIndex?: boolean;
  /** `article` for content pages (a question); marketing pages are `website`. */
  type?: 'website' | 'article';
  keywords?: string[];
  /** Article pages only. */
  modifiedTime?: string;
}

/**
 * Full per-page metadata: title, description, canonical + hreflang, Open Graph, Twitter and robots.
 * Next.js replaces (not merges) nested objects such as `openGraph`, so every page builds them in full here.
 */
export const buildMetadata = async ({
  locale,
  path = '/',
  title,
  description,
  noIndex = false,
  type = 'website',
  keywords,
  modifiedTime,
}: BuildMetadataOptions): Promise<Metadata> => {
  const { t } = await useTranslationsServer('common.seo', locale);
  const siteName = t('siteName');
  const fullTitle = typeof title === 'string' ? `${title} | ${siteName}` : title.absolute;
  const url = getAbsoluteUrl(locale, path);

  return {
    title,
    description,
    keywords,
    alternates: { canonical: url, languages: getLanguageAlternates(path) },
    robots: getRobots(noIndex),
    openGraph: {
      ...(type === 'article' ? { type, modifiedTime } : { type }),
      siteName,
      title: fullTitle,
      description,
      url,
      locale: LOCALE_OG[locale],
      alternateLocale: LOCALES.filter((item) => item !== locale).map((item) => LOCALE_OG[item]),
      // Nested objects replace the parent's, so the root-level `opengraph-image` must be referenced here.
      images: [{ url: '/opengraph-image', ...OG_IMAGE_SIZE, alt: siteName }],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: ['/twitter-image'] },
  };
};

/* -------------------------------------------------------------------------- */
/*                          JSON-LD (schema.org) builders                      */
/* -------------------------------------------------------------------------- */

const ORGANIZATION_ID = `${env.APP_URL}/#organization`;

export const webSiteJsonLd = ({
  locale,
  name,
  description,
}: {
  locale: Locale;
  name: string;
  description: string;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name,
  description,
  url: getAbsoluteUrl(locale),
  inLanguage: locale,
  publisher: { '@id': ORGANIZATION_ID },
  // Lets search engines send a query straight to the question bank.
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${getAbsoluteUrl(locale, '/questions')}?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
});

export const organizationJsonLd = ({ name, logo }: { name: string; logo: string }) => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name,
  url: env.APP_URL,
  logo,
});

interface IOffer {
  name: string;
  /** Price in VND. */
  price: number;
}

/** The product itself, with one offer per plan. */
export const softwareApplicationJsonLd = ({
  locale,
  name,
  description,
  offers,
}: {
  locale: Locale;
  name: string;
  description: string;
  offers: IOffer[];
}) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name,
  description,
  url: getAbsoluteUrl(locale),
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web',
  inLanguage: locale,
  publisher: { '@id': ORGANIZATION_ID },
  offers: offers.map((offer) => ({
    '@type': 'Offer',
    name: offer.name,
    price: offer.price,
    priceCurrency: 'VND',
    availability: 'https://schema.org/InStock',
  })),
});

export const faqJsonLd = (items: { question: string; answer: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
});

export const itemListJsonLd = (items: { name: string; url: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    url: item.url,
  })),
});

/** A question page: the prompt as headline, the answer guideline as the body. */
export const questionArticleJsonLd = ({
  url,
  title,
  description,
  body,
  section,
  level,
  keywords,
  createdAt,
  updatedAt,
  locale,
}: {
  url: string;
  title: string;
  description: string;
  body: string;
  section: string;
  level: string;
  keywords: string[];
  createdAt: string;
  updatedAt: string;
  /** Language of the question itself, not of the page chrome. */
  locale: Locale;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: title.slice(0, 110),
  description,
  articleBody: body,
  articleSection: section,
  educationalLevel: level,
  keywords: keywords.join(', '),
  inLanguage: locale,
  datePublished: createdAt,
  dateModified: updatedAt,
  mainEntityOfPage: url,
  image: `${env.APP_URL}/opengraph-image`,
  author: { '@id': ORGANIZATION_ID },
  publisher: { '@id': ORGANIZATION_ID },
});

/** Markdown to one line of plain text, cut at a word boundary: meta descriptions and structured data. */
export const toPlainText = (markdown: string, maxLength = 160): string => {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_>#|~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= maxLength) return text;

  const cut = text.slice(0, maxLength - 1);

  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), maxLength / 2)).trimEnd()}…`;
};

export const breadcrumbJsonLd = (items: { name: string; url: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});
