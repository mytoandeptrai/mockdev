import 'server-only';

import type { z } from 'zod';

import type { adminUserListQuerySchema, assignUserPlanSchema, updateAdminUserSchema } from '@/api/admin-users/schema';
import type { IAdminUser, IAdminUserDetail, IAdminUserListResponse } from '@/api/admin-users/type';
import { env } from '@/constants/env';
import { HttpStatus } from '@/enums/enum';
import type { Prisma, Profile } from '@/generated/prisma/client';
import { BillingCycle, PaymentStatus } from '@/generated/prisma/enums';
import { getDefaultPlan, getEntitlement } from '@/lib/server/billing/entitlements';
import { cancelPayosLink } from '@/lib/server/billing/payos';
import { DAY_MS, PERIOD_DAYS, YEAR_DAYS } from '@/lib/server/billing/periods';
import { serializeSummary } from '@/lib/server/interview';
import { escapeLike } from '@/lib/server/like';
import { prisma } from '@/lib/server/prisma';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** How many interviews and payments the detail page lists. */
const DETAIL_ROWS = 20;

const notFound = () => ({ status: HttpStatus.NOT_FOUND, message: 'User not found' });
const ownAccount = () => ({
  status: HttpStatus.CONFLICT,
  message: 'You cannot do this to your own account',
  errorCode: 'own_account',
});

const running = (now: Date) => ({ startsAt: { lte: now }, expiresAt: { gt: now } });

const userInclude = (now: Date) =>
  ({
    _count: { select: { sessions: true } },
    subscriptions: { where: running(now), orderBy: { startsAt: 'desc' }, take: 1, include: { plan: true } },
  }) satisfies Prisma.ProfileInclude;

type UserRecord = Prisma.ProfileGetPayload<{ include: ReturnType<typeof userInclude> }>;

const serializeUser = (user: UserRecord, defaultPlan: { id: string; name: string }): IAdminUser => {
  const term = user.subscriptions[0];

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    blockedAt: user.blockedAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    interviewCount: user._count.sessions,
    plan: term
      ? {
          id: term.planId,
          name: term.plan.name,
          isPaid: true,
          cycle: term.cycle,
          expiresAt: term.expiresAt.toISOString(),
        }
      : { id: defaultPlan.id, name: defaultPlan.name, isPaid: false, cycle: null, expiresAt: null },
  };
};

const getUser = async (id: string): Promise<IAdminUser> => {
  const [user, defaultPlan] = await Promise.all([
    prisma.profile.findUnique({ where: { id }, include: userInclude(new Date()) }),
    getDefaultPlan(),
  ]);

  if (!user) throw notFound();

  return serializeUser(user, defaultPlan);
};

export const listUsers = async ({
  page,
  pageSize,
  search,
  role,
  state,
  planId,
}: z.infer<typeof adminUserListQuerySchema>): Promise<IAdminUserListResponse> => {
  const now = new Date();
  const defaultPlan = await getDefaultPlan();
  const term = search ? escapeLike(search) : null;
  const planFilter = (): Prisma.ProfileWhereInput => {
    if (!planId) return {};
    // On the default plan = no paid term is running.
    if (planId === defaultPlan.id) return { subscriptions: { none: running(now) } };

    return { subscriptions: { some: { ...running(now), planId } } };
  };
  const where: Prisma.ProfileWhereInput = {
    ...(role ? { role } : {}),
    ...(state ? { blockedAt: state === 'BLOCKED' ? { not: null } : null } : {}),
    ...planFilter(),
    ...(term
      ? {
          OR: [
            { email: { contains: term, mode: 'insensitive' } },
            { fullName: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.profile.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: userInclude(now),
    }),
    prisma.profile.count({ where }),
  ]);

  return { items: items.map((user) => serializeUser(user, defaultPlan)), total, page, pageSize };
};

export const getUserDetail = async (id: string): Promise<IAdminUserDetail> => {
  const now = new Date();
  const profile = await prisma.profile.findUnique({ where: { id } });

  if (!profile) throw notFound();

  const [user, entitlement, savedQuestionCount, resumeCount, interviews, orders, terms] = await Promise.all([
    getUser(id),
    getEntitlement(profile),
    prisma.savedQuestion.count({ where: { userId: id } }),
    prisma.resume.count({ where: { userId: id } }),
    prisma.interviewSession.findMany({
      where: { userId: id },
      orderBy: { createdAt: 'desc' },
      take: DETAIL_ROWS,
      include: { question: { select: { title: true } } },
    }),
    prisma.paymentOrder.findMany({
      where: { userId: id },
      orderBy: { createdAt: 'desc' },
      take: DETAIL_ROWS,
      include: { plan: { select: { name: true } } },
    }),
    prisma.subscription.findMany({
      where: { userId: id, expiresAt: { gt: now } },
      orderBy: { startsAt: 'asc' },
      include: { plan: { select: { name: true } }, order: { select: { orderCode: true } } },
    }),
  ]);

  return {
    ...user,
    entitlement,
    savedQuestionCount,
    resumeCount,
    interviews: interviews.map(serializeSummary),
    orders: orders.map((order) => ({
      orderCode: order.orderCode,
      planName: order.plan.name,
      cycle: order.cycle,
      amount: order.amount,
      status: order.status,
      createdAt: order.createdAt.toISOString(),
    })),
    terms: terms.map((item) => ({
      id: item.id,
      planName: item.plan.name,
      cycle: item.cycle,
      startsAt: item.startsAt.toISOString(),
      expiresAt: item.expiresAt.toISOString(),
      isGranted: !item.order,
    })),
  };
};

/** Change the role or block/unblock. Admins cannot do either to themselves, so one working admin always remains. */
export const updateUser = async (admin: Profile, id: string, input: z.infer<typeof updateAdminUserSchema>) => {
  if (id === admin.id) throw ownAccount();

  const updated = await prisma.profile.updateMany({
    where: { id },
    data: {
      ...(input.role ? { role: input.role } : {}),
      ...(input.blocked === undefined ? {} : { blockedAt: input.blocked ? new Date() : null }),
    },
  });

  if (!updated.count) throw notFound();

  return getUser(id);
};

/** Same lock as payment settlement: a grant and a payment of one user never interleave. */
const lockUser = (tx: Prisma.TransactionClient, userId: string) =>
  tx.$executeRaw`select pg_advisory_xact_lock(hashtext(${userId}))`;

/**
 * Put a user on a plan for one month or one year, free of charge. Like a user switching plans: it starts now, the
 * running term ends (its unused allowance is lost) and terms already paid for run after it.
 */
export const assignPlan = async (id: string, { planId, cycle }: z.infer<typeof assignUserPlanSchema>) => {
  const [plan, exists] = await Promise.all([
    prisma.plan.findUnique({ where: { id: planId } }),
    prisma.profile.count({ where: { id } }),
  ]);

  if (!exists) throw notFound();
  if (!plan) throw { status: HttpStatus.NOT_FOUND, message: 'Plan not found' };
  if (plan.isDefault) return resetPlan(id);

  await prisma.$transaction(async (tx) => {
    await lockUser(tx, id);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + (cycle === BillingCycle.YEARLY ? YEAR_DAYS : PERIOD_DAYS) * DAY_MS);

    await tx.subscription.updateMany({ where: { userId: id, ...running(now) }, data: { expiresAt: now } });

    const queued = await tx.subscription.findMany({
      where: { userId: id, startsAt: { gte: now } },
      orderBy: { startsAt: 'asc' },
    });
    let next = expiresAt;

    for (const term of queued) {
      const end = new Date(next.getTime() + term.expiresAt.getTime() - term.startsAt.getTime());

      await tx.subscription.update({ where: { id: term.id }, data: { startsAt: next, expiresAt: end } });
      next = end;
    }

    await tx.subscription.create({
      data: {
        userId: id,
        planId,
        cycle,
        interviewsPerPeriod: plan.interviewsPerPeriod,
        cvPerPeriod: plan.cvPerPeriod,
        interviewsPerDay: plan.interviewsPerDay,
        startsAt: now,
        expiresAt,
      },
    });
  });

  return getUser(id);
};

/** Back to the default plan now: the running term ends and terms queued after it are dropped. */
export const resetPlan = async (id: string) => {
  if (!(await prisma.profile.count({ where: { id } }))) throw notFound();

  await prisma.$transaction(async (tx) => {
    await lockUser(tx, id);

    const now = new Date();

    await tx.subscription.deleteMany({ where: { userId: id, startsAt: { gt: now } } });
    await tx.subscription.updateMany({ where: { userId: id, ...running(now) }, data: { expiresAt: now } });
  });

  return getUser(id);
};

/**
 * Delete an account with everything it owns: CV files, then the profile (interviews, saved questions, payments and
 * usage cascade) and the Supabase auth user, so the email can register again.
 */
export const deleteUser = async (admin: Profile, id: string) => {
  if (id === admin.id) throw ownAccount();

  // A checkout still open must not stay payable once its order is gone: keep the account when it cannot be closed.
  const open = await prisma.paymentOrder.findMany({
    where: { userId: id, status: PaymentStatus.PENDING, expiresAt: { gt: new Date() } },
    select: { orderCode: true },
  });
  const closed = await Promise.all(open.map(({ orderCode }) => cancelPayosLink(orderCode, 'Account deleted')));

  if (closed.includes(false)) {
    throw { status: HttpStatus.BAD_GATEWAY, message: 'Could not cancel the open payment link of this user' };
  }

  const resumes = await prisma.resume.findMany({ where: { userId: id }, select: { fileUrl: true } });

  if (resumes.length) {
    // The admin's own session: storage policies let admins remove any CV.
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.storage
      .from(env.SUPABASE_STORAGE_BUCKET_CV)
      .remove(resumes.map(({ fileUrl }) => fileUrl));

    if (error) throw { status: HttpStatus.BAD_GATEWAY, message: 'Could not remove the CV files of this user' };
  }

  const deleted = await prisma.$transaction(async (tx) => {
    const { count } = await tx.profile.deleteMany({ where: { id } });

    await tx.$executeRaw`delete from auth.users where id = ${id}::uuid`;

    return count;
  });

  if (!deleted) throw notFound();
};
