import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/server/prisma', () => ({ prisma: {} }));

import { computeCost, parseAiUsageDays } from './ai-usage';

describe('computeCost', () => {
  const usage = { promptTokens: 1_000_000, completionTokens: 500_000 };

  it('multiplies tokens by the prices per million', () => {
    expect(computeCost(usage, { inputPrice: 0.5, outputPrice: 3 })).toBeCloseTo(2);
  });

  it('is unknown when a price is missing', () => {
    expect(computeCost(usage, { inputPrice: 0.5, outputPrice: null })).toBeNull();
    expect(computeCost(usage, { inputPrice: null, outputPrice: null })).toBeNull();
  });

  it('prefers the cost the provider reports', () => {
    expect(computeCost({ ...usage, cost: 0.0123 }, { inputPrice: 0.5, outputPrice: 3 })).toBe(0.0123);
    expect(computeCost({ ...usage, cost: 0.0123 }, { inputPrice: null, outputPrice: null })).toBe(0.0123);
  });

  it('treats free prices as a zero cost, not as unknown', () => {
    expect(computeCost(usage, { inputPrice: 0, outputPrice: 0 })).toBe(0);
  });
});

describe('parseAiUsageDays', () => {
  it('accepts the offered periods and falls back to a week', () => {
    expect(parseAiUsageDays('30')).toBe(30);
    expect(parseAiUsageDays('5')).toBe(7);
    expect(parseAiUsageDays(null)).toBe(7);
  });
});
