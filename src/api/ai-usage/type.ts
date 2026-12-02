export const AI_USAGE_DAYS = [7, 30, 90] as const;

export type TAiUsageDays = (typeof AI_USAGE_DAYS)[number];

export interface IAiUsageTotals {
  calls: number;
  errors: number;
  promptTokens: number;
  completionTokens: number;
  /** USD; `null` when no call in the group has a known cost. */
  cost: number | null;
  avgMs: number;
}

export interface IAiUsageDay extends IAiUsageTotals {
  /** `YYYY-MM-DD` in Asia/Ho_Chi_Minh. */
  day: string;
}

export interface IAiUsageProvider extends IAiUsageTotals {
  providerId: string;
  providerName: string;
  model: string;
}

export interface IAiUsageFeature extends IAiUsageTotals {
  feature: string;
}

export interface IAiUsageUser extends IAiUsageTotals {
  userId: string;
  email: string | null;
}

export interface IAiUsageError {
  id: string;
  createdAt: string;
  providerName: string;
  model: string;
  feature: string;
  status: number | null;
  error: string | null;
  ms: number;
  email: string | null;
}

export interface IAiUsage {
  days: TAiUsageDays;
  totals: IAiUsageTotals;
  byDay: IAiUsageDay[];
  byProvider: IAiUsageProvider[];
  byFeature: IAiUsageFeature[];
  topUsers: IAiUsageUser[];
  errors: IAiUsageError[];
}
