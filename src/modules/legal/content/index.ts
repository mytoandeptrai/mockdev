import { siteConfig } from '@/config/site';
import type { Locale } from '@/i18n/routing';
import type { LegalDocument, LegalPage } from '../types';
import { en } from './en';
import { vi } from './vi';

const CONTENT = { en, vi } satisfies Record<Locale, unknown>;

const VALUES: Record<string, string> = {
  name: siteConfig.name,
  url: siteConfig.appUrl,
  operator: siteConfig.operator,
  email: siteConfig.contactEmail,
};

export const getLegalDocument = (locale: Locale, page: LegalPage): LegalDocument => {
  const document = CONTENT[locale][page];

  return { ...document, body: document.body.replace(/\{(\w+)\}/g, (match, key: string) => VALUES[key] ?? match) };
};
