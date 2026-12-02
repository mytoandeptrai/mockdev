import { siteConfig } from '@/config/site';
import { createOgImage } from '@/lib/og-image';

const OG_TAGLINE = 'Question bank, CV-based roadmap, timed mock interviews and scored feedback.';

export const dynamic = 'force-static';

// One locale-agnostic image: it lives outside `[locale]`, so its URL never needs a locale prefix (no redirect for crawlers).
export function GET() {
  return createOgImage({ title: siteConfig.description, description: OG_TAGLINE });
}
