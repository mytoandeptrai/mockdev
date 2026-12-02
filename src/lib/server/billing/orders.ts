import 'server-only';

import type { adminOrderListQuerySchema } from '@/api/billing/schema';
import type { IAdminOrderListResponse, IAdminPaymentOrder, ICreateOrderBody, IPaymentOrder } from '@/api/billing/type';
import type { z } from 'zod';

import { siteConfig } from '@/config/site';
import { env } from '@/constants/env';
import { ROUTES } from '@/constants/routes';
import { HttpStatus } from '@/enums/enum';
import type { Prisma } from '@/generated/prisma/client';
import { BillingCycle, PaymentStatus } from '@/generated/prisma/enums';
import { escapeLike } from '@/lib/server/like';
import { prisma } from '@/lib/server/prisma';
import {
  cancelPayosLink,
  createPayosLink,
  getPayosStatus,
  isPaymentMock,
  isPaymentOpen,
  isPayosConfigured,
  parsePayosWebhook,
} from './payos';
import { DAY_MS, PERIOD_DAYS, YEAR_DAYS } from './periods';

const LINK_TTL_MS = 15 * 60 * 1000;
/** A cancelled or expired order is still checked this long: the money may arrive after the window closes. */
const RECHECK_CLOSED_MS = 48 * 60 * 60 * 1000;
/** Bank accounts not linked through PayOS accept at most 9 characters of transfer content. */
const MAX_DESCRIPTION = 9;

const orderInclude = { plan: { select: { name: true } } } satisfies Prisma.PaymentOrderInclude;
const adminOrderInclude = {
  ...orderInclude,
  user: { select: { id: true, email: true, fullName: true } },
} satisfies Prisma.PaymentOrderInclude;

type OrderRecord = Prisma.PaymentOrderGetPayload<{ include: typeof orderInclude }>;
type AdminOrderRecord = Prisma.PaymentOrderGetPayload<{ include: typeof adminOrderInclude }>;

const serializeOrder = (order: OrderRecord): IPaymentOrder => ({
  orderCode: order.orderCode,
  status: order.status,
  amount: order.amount,
  cycle: order.cycle,
  planName: order.plan.name,
  checkoutUrl: order.checkoutUrl,
  transfer: order.transfer as IPaymentOrder['transfer'],
  mock: !order.paymentLinkId && isPaymentMock(),
  expiresAt: order.expiresAt.toISOString(),
  createdAt: order.createdAt.toISOString(),
  paidAt: order.paidAt?.toISOString() ?? null,
});

const serializeAdminOrder = (order: AdminOrderRecord): IAdminPaymentOrder => ({
  ...serializeOrder(order),
  user: order.user,
  amountPaid: order.amountPaid,
  reference: order.reference,
  note: order.note,
});

const paymentClosed = () => ({
  status: HttpStatus.SERVICE_UNAVAILABLE,
  message: 'Payments are not open yet',
  errorCode: 'payment_closed',
});

const notFound = () => ({ status: HttpStatus.NOT_FOUND, message: 'Order not found' });

/** An amount from the gateway counts only when it is a positive whole number. */
export const parseAmount = (value: unknown): number | null => {
  let amount = Number.NaN;

  if (typeof value === 'number') amount = value;
  else if (typeof value === 'string' && /^\d+$/.test(value)) amount = Number(value);

  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
};

/**
 * Record money received for an order, exactly once. Enough money starts the paid term; a short payment
 * only leaves a note for an admin. `paid === null` (amount unknown) changes nothing.
 */
export const settleOrder = async (orderCode: number, paid: number | null, reference: string, force = false) => {
  if (paid === null && !force) return;

  const owner = await prisma.paymentOrder.findUnique({ where: { orderCode }, select: { userId: true } });

  if (!owner) return;

  await prisma.$transaction(async (tx) => {
    // One settlement per user at a time: two orders clearing together must not read the same expiry.
    await tx.$executeRaw`select pg_advisory_xact_lock(hashtext(${owner.userId}))`;

    const order = await tx.paymentOrder.findUnique({ where: { orderCode } });

    if (!order || order.status === PaymentStatus.PAID) return;

    if (!force && paid !== null && paid < order.amount) {
      await tx.paymentOrder.update({
        where: { orderCode },
        data: { amountPaid: paid, reference, note: `SHORT ${paid}/${order.amount}` },
      });

      return;
    }

    const now = new Date();
    // Renewing the running plan extends it; any other plan starts now and replaces the current term.
    const running = await tx.subscription.findFirst({
      where: { userId: order.userId, startsAt: { lte: now }, expiresAt: { gt: now } },
      orderBy: { startsAt: 'desc' },
    });
    // Only the plan in use right now is renewed; a queued term of the bought plan does not delay a switch.
    const current =
      running?.planId === order.planId
        ? await tx.subscription.findFirst({
            where: { userId: order.userId, planId: order.planId, expiresAt: { gt: now } },
            orderBy: { expiresAt: 'desc' },
          })
        : null;
    const startsAt = current?.expiresAt ?? now;
    const days = order.cycle === BillingCycle.YEARLY ? YEAR_DAYS : PERIOD_DAYS;

    const expiresAt = new Date(startsAt.getTime() + days * DAY_MS);

    if (!current) {
      // The running term ends here: its unused allowance is not carried over.
      await tx.subscription.updateMany({
        where: { userId: order.userId, startsAt: { lte: now }, expiresAt: { gt: now } },
        data: { expiresAt: now },
      });
    }

    // Terms already paid for that would start during the new one are kept: they run after it.
    const queued = await tx.subscription.findMany({
      where: { userId: order.userId, startsAt: { gte: startsAt } },
      orderBy: { startsAt: 'asc' },
    });
    let next = expiresAt;

    for (const term of queued) {
      const end = new Date(next.getTime() + term.expiresAt.getTime() - term.startsAt.getTime());

      await tx.subscription.update({ where: { id: term.id }, data: { startsAt: next, expiresAt: end } });
      next = end;
    }

    const subscription = await tx.subscription.create({
      data: {
        userId: order.userId,
        planId: order.planId,
        cycle: order.cycle,
        interviewsPerPeriod: order.interviewsPerPeriod,
        cvPerPeriod: order.cvPerPeriod,
        interviewsPerDay: order.interviewsPerDay,
        startsAt,
        expiresAt,
      },
    });

    await tx.paymentOrder.update({
      where: { orderCode },
      data: {
        status: PaymentStatus.PAID,
        paidAt: now,
        reference,
        subscriptionId: subscription.id,
        ...(paid === null ? {} : { amountPaid: paid }),
        ...(force ? {} : { note: null }),
      },
    });
  });
};

const closeOrder = (orderCode: number, status: PaymentStatus) =>
  prisma.paymentOrder.updateMany({ where: { orderCode, status: PaymentStatus.PENDING }, data: { status } });

/**
 * Ask PayOS about an order and act on the answer: paid starts the term once, cancelled or expired closes it.
 * Returns the PayOS status, or `null` when PayOS cannot answer.
 */
export const reconcileOrder = async (orderCode: number): Promise<string | null> => {
  if (!isPayosConfigured()) {
    // Simulated payments have no gateway: only the payment window can run out.
    await prisma.paymentOrder.updateMany({
      where: { orderCode, status: PaymentStatus.PENDING, expiresAt: { lt: new Date() } },
      data: { status: PaymentStatus.EXPIRED },
    });

    return null;
  }

  const answer = await getPayosStatus(orderCode);

  if (!answer) return null;

  const paid = parseAmount(answer.amountPaid);
  const reference = answer.reference ?? 'lookup';

  if (answer.status === 'PAID' || answer.status === 'UNDERPAID') {
    await settleOrder(orderCode, paid, reference);
  } else if (answer.status === 'CANCELLED' || answer.status === 'EXPIRED') {
    await closeOrder(orderCode, answer.status === 'CANCELLED' ? PaymentStatus.CANCELLED : PaymentStatus.EXPIRED);
    // Money can arrive just before the link closes: a closed order that was paid still counts.
    if (paid) await settleOrder(orderCode, paid, reference);
  }

  return answer.status;
};

/** Withdraw the payment link, then check once more in case the money had already arrived. */
const cancelOrderLink = async (orderCode: number) => {
  await cancelPayosLink(orderCode, 'Cancelled by the user');

  if (!(await reconcileOrder(orderCode)) && !isPayosConfigured()) {
    await closeOrder(orderCode, PaymentStatus.CANCELLED);
  }
};

const findOwned = async (orderCode: number, userId: string) => {
  const order = Number.isSafeInteger(orderCode)
    ? await prisma.paymentOrder.findFirst({ where: { orderCode, userId }, include: orderInclude })
    : null;

  if (!order) throw notFound();

  return order;
};

/** Open a payment for a plan. Any order the user still had open is closed first: one payment window at a time. */
export const createOrder = async (userId: string, { planId, cycle }: ICreateOrderBody) => {
  if (!isPaymentOpen()) throw paymentClosed();

  const plan = await prisma.plan.findFirst({ where: { id: planId, isActive: true, isDefault: false } });
  const amount = cycle === BillingCycle.YEARLY ? plan?.priceYearly : plan?.priceMonthly;

  if (!plan || !amount) throw { status: HttpStatus.NOT_FOUND, message: 'Plan not available' };

  const pending = await prisma.paymentOrder.findMany({
    where: { userId, status: PaymentStatus.PENDING },
    select: { orderCode: true },
    take: 20,
  });

  await Promise.allSettled(pending.map(({ orderCode }) => cancelOrderLink(orderCode)));

  const expiresAt = new Date(Date.now() + LINK_TTL_MS);
  const order = await prisma.paymentOrder.create({
    data: {
      userId,
      planId,
      cycle,
      amount,
      interviewsPerPeriod: plan.interviewsPerPeriod,
      cvPerPeriod: plan.cvPerPeriod,
      interviewsPerDay: plan.interviewsPerDay,
      expiresAt,
    },
  });
  const returnUrl = `${env.APP_URL}${ROUTES.BILLING}?order=${order.orderCode}`;

  try {
    const link = await createPayosLink({
      orderCode: order.orderCode,
      amount,
      description: `MD${order.orderCode}`.slice(0, MAX_DESCRIPTION),
      returnUrl,
      cancelUrl: `${returnUrl}&cancelled=1`,
      expiresAt: Math.floor(expiresAt.getTime() / 1000),
      itemName: `${siteConfig.name} ${plan.name}`,
    });
    const saved = await prisma.paymentOrder.update({
      where: { orderCode: order.orderCode },
      data: {
        checkoutUrl: link.checkoutUrl,
        paymentLinkId: link.paymentLinkId,
        transfer: link.transfer ?? undefined,
      },
      include: orderInclude,
    });

    return serializeOrder(saved);
  } catch {
    await prisma.paymentOrder.update({
      where: { orderCode: order.orderCode },
      data: { status: PaymentStatus.FAILED },
    });

    throw {
      status: HttpStatus.BAD_GATEWAY,
      message: 'The payment gateway is failing, try again shortly',
      errorCode: 'payment_gateway',
    };
  }
};

/** An order of the user, refreshed from PayOS while its outcome can still change. */
export const getOrder = async (userId: string, orderCode: number) => {
  const order = await findOwned(orderCode, userId);
  const isClosed = order.status === PaymentStatus.CANCELLED || order.status === PaymentStatus.EXPIRED;
  const recentlyClosed = isClosed && Date.now() - order.createdAt.getTime() < RECHECK_CLOSED_MS;

  if (order.status !== PaymentStatus.PENDING && !recentlyClosed) return serializeOrder(order);

  await reconcileOrder(orderCode);

  return serializeOrder(await findOwned(orderCode, userId));
};

export const cancelOrder = async (userId: string, orderCode: number) => {
  const order = await findOwned(orderCode, userId);

  if (order.status === PaymentStatus.PENDING) await cancelOrderLink(orderCode);

  return getOrder(userId, orderCode);
};

/** Simulated payment of a pending order. Only exists while payments are mocked. */
export const mockPayOrder = async (userId: string, orderCode: number) => {
  if (!isPaymentMock()) throw notFound();

  const order = await findOwned(orderCode, userId);

  if (order.status !== PaymentStatus.PENDING || order.expiresAt < new Date()) {
    throw { status: HttpStatus.CONFLICT, message: 'The order is no longer open' };
  }

  await settleOrder(orderCode, order.amount, 'MOCK');

  return getOrder(userId, orderCode);
};

export const listOrders = async (userId: string) => {
  const orders = await prisma.paymentOrder.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: orderInclude,
  });

  return orders.map(serializeOrder);
};

/**
 * PayOS webhook. It is only a signal: the amount is read back from PayOS, never from the request body.
 * Resolves for anything PayOS should not retry; throws to make it retry.
 */
export const handlePayosWebhook = async (body: unknown) => {
  if (!isPayosConfigured()) throw paymentClosed();

  const hook = parsePayosWebhook(body);

  if (!hook) throw { status: HttpStatus.UNAUTHORIZED, message: 'Invalid signature' };

  // PayOS sends sample data without a real order when the webhook URL is saved: answer 200 and do nothing.
  if (!hook.success || !(await prisma.paymentOrder.findUnique({ where: { orderCode: hook.orderCode } }))) return;

  if (!(await reconcileOrder(hook.orderCode))) {
    throw { status: HttpStatus.INTERNAL_SERVER_ERROR, message: 'retry' };
  }
};

export const listAllOrders = async ({
  page,
  pageSize,
  status,
  search,
}: z.infer<typeof adminOrderListQuerySchema>): Promise<IAdminOrderListResponse> => {
  const term = search ? escapeLike(search) : null;
  const code = search && /^\d{1,9}$/.test(search) ? Number(search) : null;
  const where: Prisma.PaymentOrderWhereInput = {
    ...(status ? { status } : {}),
    ...(term
      ? {
          OR: [
            { user: { email: { contains: term, mode: 'insensitive' } } },
            { user: { fullName: { contains: term, mode: 'insensitive' } } },
            ...(code ? [{ orderCode: code }] : []),
          ],
        }
      : {}),
  };
  const [items, total, revenue] = await Promise.all([
    prisma.paymentOrder.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: adminOrderInclude,
    }),
    prisma.paymentOrder.count({ where }),
    prisma.paymentOrder.aggregate({ where: { status: PaymentStatus.PAID }, _sum: { amount: true } }),
  ]);

  return { items: items.map(serializeAdminOrder), total, page, pageSize, revenue: revenue._sum.amount ?? 0 };
};

/** An admin confirms an order by hand (e.g. after checking a short or late transfer in the bank statement). */
export const activateOrder = async (orderCode: number, adminEmail: string) => {
  const exists = Number.isSafeInteger(orderCode)
    ? await prisma.paymentOrder.findUnique({ where: { orderCode }, select: { status: true } })
    : null;

  if (!exists) throw notFound();
  if (exists.status === PaymentStatus.PAID) throw { status: HttpStatus.CONFLICT, message: 'Order already paid' };

  await cancelPayosLink(orderCode, 'Confirmed by an admin');
  await settleOrder(orderCode, null, `ADMIN ${adminEmail}`, true);

  const order = await prisma.paymentOrder.findUniqueOrThrow({ where: { orderCode }, include: adminOrderInclude });

  return serializeAdminOrder(order);
};
