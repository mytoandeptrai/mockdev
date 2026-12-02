import 'server-only';

import { listPlans } from '@/lib/server/billing/entitlements';
import { countQuestionsByCategory } from '@/lib/server/questions';

/**
 * Database reads of the marketing pages. They are prerendered, so a build without a database (e.g. an image
 * build) must still succeed: the page then shows no numbers until its next revalidation.
 */
export const getQuestionCounts = async () => {
  const byCategory: Awaited<ReturnType<typeof countQuestionsByCategory>> = await countQuestionsByCategory().catch(
    () => ({})
  );

  return { byCategory, total: Object.values(byCategory).reduce((sum, count) => sum + (count ?? 0), 0) };
};

export const getPublicPlans = () => listPlans().catch(() => []);

/** `1934` -> `1900`: a number that stays true while the bank grows ("1900+ questions"). */
export const roundDown = (count: number) => (count >= 100 ? Math.floor(count / 100) * 100 : count);
