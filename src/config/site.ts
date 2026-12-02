import { env, isProductionEnv } from '@/constants/env';

export type SiteConfig = typeof siteConfig;

export { isProductionEnv };

/** Locale-independent site facts. Localised copy lives in `src/messages/<locale>/common.json`. */
export const siteConfig = {
  appUrl: env.APP_URL,
  name: 'StaffMock',
  shortName: 'StaffMock',
  description: 'AI mock interviews for software engineers',
  /** Square brand mark, used by the Organization structured data. */
  logo: `${env.APP_URL}/icon-512.png`,
  /** Who runs the site, shown on the policy and contact pages. */
  operator: 'Toàn Mỹ',
  contactEmail: 'mytoandn@gmail.com',
};
