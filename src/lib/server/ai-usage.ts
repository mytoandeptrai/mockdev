import 'server-only';

import {
  AI_USAGE_DAYS,
  type IAiUsage,
  type IAiUsageError,
  type IAiUsageTotals,
  type TAiUsageDays,
} from '@/api/ai-usage/type';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/server/prisma';

/** What a call was for; shown per feature in the admin statistics. */
export type TAiFeature =
  | 'interview'
  | 'hint'
  | 'feedback'
  | 'outline'
  | 'resume'
  | 'job_match'
  | 'transcription'
  | 'ingestion';

/** Who and what an AI call is charged to in the statistics. */
export interface IAiCallContext {
  feature: TAiFeature;
  /** The signed-in user whose action caused the call; omitted for admin jobs. */
  userId?: string;
}

export interface IAiTokenUsage {
  promptTokens: number;
  completionTokens: number;
  /** USD, when the provider reports it (OpenRouter-style `usage.cost`). */
  cost?: number;
}

export interface IAiPrices {
  /** USD per 1,000,000 tokens. */
  inputPrice: number | null;
  outputPrice: number | null;
}

/** The provider's own figure wins; otherwise the admin's prices, when both are set. */
export const computeCost = (usage: IAiTokenUsage, prices: IAiPrices): number | null => {
  if (typeof usage.cost === 'number' && Number.isFinite(usage.cost) && usage.cost >= 0) return usage.cost;
  if (prices.inputPrice === null || prices.outputPrice === null) return null;

  return (usage.promptTokens * prices.inputPrice + usage.completionTokens * prices.outputPrice) / 1_000_000;
};

interface IAiCallRecord extends IAiCallContext {
  provider: { id: string; name: string; model: string } & IAiPrices;
  ms: number;
  usage?: IAiTokenUsage;
  error?: { message: string; status?: number };
}

/** Never throws: a statistics row must not fail the request it describes. */
export const logAiCall = async ({ provider, feature, userId, ms, usage, error }: IAiCallRecord): Promise<void> => {
  try {
    const cost = usage ? computeCost(usage, provider) : null;

    await prisma.aiCall.create({
      data: {
        userId: userId ?? null,
        providerId: provider.id,
        providerName: provider.name,
        model: provider.model,
        feature,
        ok: !error,
        status: error?.status ?? null,
        error: error ? error.message.slice(0, 500) : null,
        promptTokens: usage?.promptTokens ?? 0,
        completionTokens: usage?.completionTokens ?? 0,
        cost: cost === null ? null : cost.toFixed(8),
        ms: Math.round(ms),
      },
    });
  } catch (cause) {
    console.error(`Could not log the AI call: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
};

export const parseAiUsageDays = (value: string | null): TAiUsageDays =>
  AI_USAGE_DAYS.find((days) => String(days) === value) ?? 7;

interface IAggregateRow {
  calls: bigint;
  errors: bigint;
  promptTokens: bigint | null;
  completionTokens: bigint | null;
  cost: Prisma.Decimal | null;
  avgMs: number | null;
}

const AGGREGATES = Prisma.sql`
  count(*) as "calls",
  count(*) filter (where not "ok") as "errors",
  sum("promptTokens") as "promptTokens",
  sum("completionTokens") as "completionTokens",
  sum("cost") as "cost",
  avg("ms") filter (where "ok")::float8 as "avgMs"`;

const toTotals = (row: IAggregateRow | undefined): IAiUsageTotals => ({
  calls: Number(row?.calls ?? 0),
  errors: Number(row?.errors ?? 0),
  promptTokens: Number(row?.promptTokens ?? 0),
  completionTokens: Number(row?.completionTokens ?? 0),
  cost: row?.cost == null ? null : Number(row.cost),
  avgMs: Math.round(row?.avgMs ?? 0),
});

const TIME_ZONE = 'Asia/Ho_Chi_Minh';
const TOP_USERS = 10;
const RECENT_ERRORS = 30;

/** Statistics of the last `days` days, for the admin page. */
export const getAiUsage = async (days: TAiUsageDays): Promise<IAiUsage> => {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const where = Prisma.sql`where "createdAt" >= ${since}`;

  const [totals, byDay, byProvider, byFeature, topUsers, errors] = await Promise.all([
    prisma.$queryRaw<IAggregateRow[]>`select ${AGGREGATES} from "ai_calls" ${where}`,
    prisma.$queryRaw<(IAggregateRow & { day: string })[]>`
      select to_char("createdAt" at time zone 'UTC' at time zone ${TIME_ZONE}, 'YYYY-MM-DD') as "day", ${AGGREGATES}
      from "ai_calls" ${where} group by 1 order by 1 desc`,
    prisma.$queryRaw<(IAggregateRow & { providerId: string; providerName: string; model: string })[]>`
      select "providerId", "providerName", "model", ${AGGREGATES}
      from "ai_calls" ${where} group by 1, 2, 3 order by count(*) desc`,
    prisma.$queryRaw<(IAggregateRow & { feature: string })[]>`
      select "feature", ${AGGREGATES} from "ai_calls" ${where} group by 1 order by count(*) desc`,
    prisma.$queryRaw<(IAggregateRow & { userId: string; email: string | null })[]>`
      select c."userId"::text as "userId", p."email", ${AGGREGATES}
      from "ai_calls" c left join "profiles" p on p."id" = c."userId"
      where c."createdAt" >= ${since} and c."userId" is not null
      group by 1, 2 order by sum(c."cost") desc nulls last, sum(c."promptTokens" + c."completionTokens") desc
      limit ${TOP_USERS}`,
    prisma.aiCall.findMany({
      where: { ok: false, createdAt: { gte: since } },
      orderBy: { createdAt: 'desc' },
      take: RECENT_ERRORS,
      include: { user: { select: { email: true } } },
    }),
  ]);

  return {
    days,
    totals: toTotals(totals[0]),
    byDay: byDay.map((row) => ({ day: row.day, ...toTotals(row) })),
    byProvider: byProvider.map((row) => ({
      providerId: row.providerId,
      providerName: row.providerName,
      model: row.model,
      ...toTotals(row),
    })),
    byFeature: byFeature.map((row) => ({ feature: row.feature, ...toTotals(row) })),
    topUsers: topUsers.map((row) => ({ userId: row.userId, email: row.email, ...toTotals(row) })),
    errors: errors.map(
      (row): IAiUsageError => ({
        id: row.id.toString(),
        createdAt: row.createdAt.toISOString(),
        providerName: row.providerName,
        model: row.model,
        feature: row.feature,
        status: row.status,
        error: row.error,
        ms: row.ms,
        email: row.user?.email ?? null,
      })
    ),
  };
};
