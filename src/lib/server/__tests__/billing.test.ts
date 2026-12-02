import { describe, expect, it } from 'vitest';

import { sameSignature, signCreate, signData } from '../billing/payos-signature';
import { DAY_MS, termPeriodBounds, vnDayStart, vnMonthBounds } from '../billing/periods';

describe('billing periods', () => {
  it('starts the day and the month at midnight in Vietnam (UTC+7)', () => {
    // 2026-12-01 00:30 in Vietnam is still 2026-11-30 in UTC.
    const now = new Date('2026-11-30T17:30:00.000Z');

    expect(vnDayStart(now).toISOString()).toBe('2026-11-30T17:00:00.000Z');
    expect(vnMonthBounds(now).start.toISOString()).toBe('2026-11-30T17:00:00.000Z');
    expect(vnMonthBounds(now).end.toISOString()).toBe('2026-12-31T17:00:00.000Z');
  });

  it('refills a yearly term every 30 days and ends the last window with the term', () => {
    const startsAt = new Date('2026-01-01T00:00:00.000Z');
    const expiresAt = new Date(startsAt.getTime() + 365 * DAY_MS);
    const second = termPeriodBounds(startsAt, expiresAt, new Date(startsAt.getTime() + 45 * DAY_MS));
    const last = termPeriodBounds(startsAt, expiresAt, new Date(startsAt.getTime() + 364 * DAY_MS));

    expect(second.start.getTime()).toBe(startsAt.getTime() + 30 * DAY_MS);
    expect(second.end.getTime()).toBe(startsAt.getTime() + 60 * DAY_MS);
    expect(last.start.getTime()).toBe(startsAt.getTime() + 360 * DAY_MS);
    expect(last.end.getTime()).toBe(expiresAt.getTime());
  });
});

describe('payos signatures', () => {
  it('signs webhook data with sorted keys and empty nulls, and rejects a tampered body', () => {
    const data = { orderCode: 100001, amount: 99000, reference: null, code: '00' };
    const signature = signData('secret', data);

    expect(signData('secret', { code: '00', reference: null, amount: 99000, orderCode: 100001 })).toBe(signature);
    expect(sameSignature(signData('secret', { ...data, amount: 1 }), signature)).toBe(false);
    expect(sameSignature(signData('other', data), signature)).toBe(false);
  });

  it('signs a payment link with the five fields in alphabetical order', () => {
    const fields = { orderCode: 1, amount: 2, description: 'MD1', returnUrl: 'r', cancelUrl: 'c' };

    expect(signCreate('k', fields)).toMatch(/^[0-9a-f]{64}$/);
    expect(signCreate('k', fields)).not.toBe(signCreate('k', { ...fields, amount: 3 }));
  });
});
