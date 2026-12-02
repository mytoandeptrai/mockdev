import { ROUTES } from '@/constants/routes';

export const LEGAL_PAGES = ['privacy', 'terms', 'refund', 'sources', 'about'] as const;

export type LegalPage = (typeof LEGAL_PAGES)[number];

export interface LegalDocument {
  title: string;
  /** Meta description. */
  description: string;
  /** Markdown. `{name}`, `{url}`, `{operator}` and `{email}` are replaced from the site config. */
  body: string;
}

export type LegalContent = Record<LegalPage, LegalDocument>;

export const LEGAL_PAGE_ROUTES: Record<LegalPage, string> = {
  privacy: ROUTES.PRIVACY,
  terms: ROUTES.TERMS,
  refund: ROUTES.REFUND_POLICY,
  sources: ROUTES.CONTENT_SOURCES,
  about: ROUTES.ABOUT,
};

/** Date of the current version of the documents (ISO). Update it when their text changes. */
export const LEGAL_UPDATED_AT = '2026-12-02';
