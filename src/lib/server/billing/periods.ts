export const DAY_MS = 24 * 60 * 60 * 1000;
export const PERIOD_DAYS = 30;
export const YEAR_DAYS = 365;

/** Daily and monthly limits follow the Vietnamese calendar (UTC+7, no daylight saving). */
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Start of the Vietnamese day `now` falls in. */
export const vnDayStart = (now: Date) =>
  new Date(Math.floor((now.getTime() + VN_OFFSET_MS) / DAY_MS) * DAY_MS - VN_OFFSET_MS);

/** Start of the Vietnamese calendar month `now` falls in, and of the next one. */
export const vnMonthBounds = (now: Date) => {
  const local = new Date(now.getTime() + VN_OFFSET_MS);
  const at = (monthOffset: number) =>
    new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + monthOffset, 1) - VN_OFFSET_MS);

  return { start: at(0), end: at(1) };
};

/** The 30-day allowance window of a paid term that `now` falls in. The last window ends with the term. */
export const termPeriodBounds = (startsAt: Date, expiresAt: Date, now: Date) => {
  const periodMs = PERIOD_DAYS * DAY_MS;
  const index = Math.max(0, Math.floor((now.getTime() - startsAt.getTime()) / periodMs));
  const start = new Date(startsAt.getTime() + index * periodMs);

  return { start, end: new Date(Math.min(start.getTime() + periodMs, expiresAt.getTime())) };
};
