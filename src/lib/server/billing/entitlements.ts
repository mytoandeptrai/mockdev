import 'server-only';

import type { IEntitlement, IPlan } from '@/api/billing/type';
import { HttpStatus } from '@/enums/enum';
import type { Plan, Profile } from '@/generated/prisma/client';
import { Role, UsageKind } from '@/generated/prisma/enums';
import { prisma } from '@/lib/server/prisma';
import { isPaymentMock, isPaymentOpen } from './payos';
import { termPeriodBounds, vnDayStart, vnMonthBounds } from './periods';

const DEFAULT_PLANS = [
  {
    code: 'FREE',
    name: 'Free',
    description: 'Try mock interviews and one CV review each month.',
    interviewsPerPeriod: 2,
    cvPerPeriod: 1,
    interviewsPerDay: 1,
    isDefault: true,
    sortOrder: 0,
  },
  {
    code: 'PRO',
    name: 'Pro',
    description: 'For steady weekly practice.',
    priceMonthly: 99_000,
    priceYearly: 799_000,
    interviewsPerPeriod: 30,
    cvPerPeriod: 10,
    interviewsPerDay: 5,
    sortOrder: 1,
  },
  {
    code: 'MAX',
    name: 'Max',
    description: 'For intensive preparation before interviews.',
    priceMonthly: 199_000,
    priceYearly: 1_599_000,
    interviewsPerPeriod: 100,
    cvPerPeriod: 30,
    interviewsPerDay: 15,
    sortOrder: 2,
  },
];

/** First run: create the starter plans admins then edit. */
const ensurePlans = async () => {
  if (await prisma.plan.count()) return;

  await prisma.plan.createMany({ data: DEFAULT_PLANS, skipDuplicates: true });
};

export const serializePlan = (plan: Plan): IPlan => ({
  id: plan.id,
  code: plan.code,
  name: plan.name,
  description: plan.description,
  priceMonthly: plan.priceMonthly,
  priceYearly: plan.priceYearly,
  interviewsPerPeriod: plan.interviewsPerPeriod,
  cvPerPeriod: plan.cvPerPeriod,
  interviewsPerDay: plan.interviewsPerDay,
  isDefault: plan.isDefault,
  isActive: plan.isActive,
  sortOrder: plan.sortOrder,
});

export const listPlans = async ({ includeInactive = false } = {}) => {
  await ensurePlans();

  const plans = await prisma.plan.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { priceMonthly: 'asc' }],
  });

  return plans.map(serializePlan);
};

export const getDefaultPlan = async () => {
  await ensurePlans();

  const plan = await prisma.plan.findFirst({ where: { isDefault: true } });

  if (!plan) throw { status: HttpStatus.INTERNAL_SERVER_ERROR, message: 'No default plan is configured' };

  return plan;
};

/** The paid term running right now, if any. */
const getActiveSubscription = (userId: string, now: Date) =>
  prisma.subscription.findFirst({
    where: { userId, startsAt: { lte: now }, expiresAt: { gt: now } },
    orderBy: { startsAt: 'desc' },
    include: { plan: true },
  });

/** Limits, period and what was charged to: a paid term, or the default plan for the calendar month. */
const resolveAllowance = async (userId: string, now: Date) => {
  const subscription = await getActiveSubscription(userId, now);

  if (subscription) {
    return {
      plan: subscription.plan,
      subscription,
      limits: subscription,
      period: termPeriodBounds(subscription.startsAt, subscription.expiresAt, now),
    };
  }

  const plan = await getDefaultPlan();

  return { plan, subscription: null, limits: plan, period: vnMonthBounds(now) };
};

type Allowance = Awaited<ReturnType<typeof resolveAllowance>>;
type Client = Pick<typeof prisma, 'usageEvent'>;

const countUsage = async (client: Client, userId: string, allowance: Allowance, now: Date) => {
  const inPeriod = {
    userId,
    subscriptionId: allowance.subscription?.id ?? null,
    createdAt: { gte: allowance.period.start },
  };
  const [interviews, cv, interviewsToday] = await Promise.all([
    client.usageEvent.count({ where: { ...inPeriod, kind: UsageKind.INTERVIEW } }),
    client.usageEvent.count({ where: { ...inPeriod, kind: UsageKind.CV } }),
    client.usageEvent.count({ where: { userId, kind: UsageKind.INTERVIEW, createdAt: { gte: vnDayStart(now) } } }),
  ]);

  return { interviews, cv, interviewsToday };
};

export const getEntitlement = async (profile: Profile): Promise<IEntitlement> => {
  const now = new Date();
  const allowance = await resolveAllowance(profile.id, now);
  const used = await countUsage(prisma, profile.id, allowance, now);
  const isUnlimited = profile.role === Role.ADMIN;
  const limit = (value: number | null) => (isUnlimited ? null : value);

  return {
    planId: allowance.plan.id,
    planCode: allowance.plan.code,
    planName: allowance.plan.name,
    isPaid: Boolean(allowance.subscription),
    isUnlimited,
    cycle: allowance.subscription?.cycle ?? null,
    expiresAt: allowance.subscription?.expiresAt.toISOString() ?? null,
    periodEndsAt: allowance.period.end.toISOString(),
    interviews: { used: used.interviews, limit: limit(allowance.limits.interviewsPerPeriod) },
    cv: { used: used.cv, limit: limit(allowance.limits.cvPerPeriod) },
    interviewsToday: { used: used.interviewsToday, limit: limit(allowance.limits.interviewsPerDay) },
    paymentOpen: isPaymentOpen(),
    paymentMock: isPaymentMock(),
  };
};

/**
 * Charge one use of a metered AI action, or reject with a 403 whose `code` says which limit was hit
 * (`quota_period` or `quota_day`). Returns the event id to refund if the action then fails; `null` for admins.
 */
export const consumeUsage = async (profile: Profile, kind: UsageKind): Promise<string | null> => {
  if (profile.role === Role.ADMIN) return null;

  const now = new Date();
  const allowance = await resolveAllowance(profile.id, now);

  return prisma.$transaction(async (tx) => {
    // One charge at a time per account, so two parallel requests cannot both take the last use.
    await tx.$executeRaw`select pg_advisory_xact_lock(hashtext(${profile.id}))`;

    const used = await countUsage(tx, profile.id, allowance, now);
    const isInterview = kind === UsageKind.INTERVIEW;
    const periodLimit = isInterview ? allowance.limits.interviewsPerPeriod : allowance.limits.cvPerPeriod;
    const dayLimit = allowance.limits.interviewsPerDay;

    if ((isInterview ? used.interviews : used.cv) >= periodLimit) {
      throw { status: HttpStatus.FORBIDDEN, message: 'Plan allowance used up', errorCode: 'quota_period' };
    }

    if (isInterview && dayLimit !== null && used.interviewsToday >= dayLimit) {
      throw { status: HttpStatus.FORBIDDEN, message: 'Daily interview limit reached', errorCode: 'quota_day' };
    }

    const event = await tx.usageEvent.create({
      data: { userId: profile.id, kind, subscriptionId: allowance.subscription?.id ?? null },
    });

    return event.id;
  });
};

/** Give a use back when the charged action failed. */
export const refundUsage = async (eventId: string | null) => {
  if (eventId) await prisma.usageEvent.deleteMany({ where: { id: eventId } });
};

export const attachUsage = async (eventId: string | null, refId: string) => {
  if (eventId) await prisma.usageEvent.updateMany({ where: { id: eventId }, data: { refId } });
};

type PlanInput = Omit<IPlan, 'id' | 'code' | 'isDefault'>;

/** The default plan is free and always on: it is what every account falls back to. */
const planData = (input: PlanInput, isDefault: boolean) =>
  isDefault ? { ...input, priceMonthly: 0, priceYearly: 0, isActive: true } : input;

export const createPlan = async ({ code, ...input }: PlanInput & { code: string }) => {
  if (await prisma.plan.findUnique({ where: { code }, select: { id: true } })) {
    throw {
      status: HttpStatus.CONFLICT,
      message: 'A plan with this code already exists',
      errorCode: 'plan_code_taken',
    };
  }

  return serializePlan(await prisma.plan.create({ data: { code, ...input } }));
};

/** Edits reach orders created from now on: running terms keep the limits they were bought with. */
export const updatePlan = async (id: string, input: PlanInput) => {
  const plan = await prisma.plan.findFirst({ where: { id }, select: { isDefault: true } }).catch(() => null);

  if (!plan) throw { status: HttpStatus.NOT_FOUND, message: 'Plan not found' };

  return serializePlan(await prisma.plan.update({ where: { id }, data: planData(input, plan.isDefault) }));
};
