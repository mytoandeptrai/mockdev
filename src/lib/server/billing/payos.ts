import 'server-only';

import { env } from '@/constants/env';
import { AppEnv } from '@/enums/enum';
import { type ICreateLinkFields, sameSignature, signCreate, signData } from './payos-signature';

const TIMEOUT_MS = 15_000;

export interface IPayosLink {
  checkoutUrl: string | null;
  paymentLinkId: string | null;
  transfer: {
    qrCode: string;
    bin: string;
    accountNumber: string;
    accountName: string;
    description: string;
  } | null;
}

export interface IPayosStatus {
  status: string;
  amountPaid: unknown;
  reference: string | null;
}

interface IPayosReply<T> {
  code: string;
  data: T | null;
}

const keys = () => ({
  clientId: env.PAYOS_CLIENT_ID ?? '',
  apiKey: env.PAYOS_API_KEY ?? '',
  checksum: env.PAYOS_CHECKSUM_KEY ?? '',
});

export const isPayosConfigured = () => Boolean(keys().clientId && keys().apiKey && keys().checksum);

/** Simulated payments: only without real keys, only when asked for, never in production. */
export const isPaymentMock = () => !isPayosConfigured() && env.PAYMENT_MOCK && env.APP_ENV !== AppEnv.PRODUCTION;

export const isPaymentOpen = () => isPayosConfigured() || isPaymentMock();

const request = async <T>(path: string, init: { method?: string; body?: string } = {}) => {
  const { clientId, apiKey } = keys();
  const response = await fetch(`${env.PAYOS_BASE_URL}${path}`, {
    method: init.method ?? 'GET',
    body: init.body,
    headers: { 'content-type': 'application/json', 'x-client-id': clientId, 'x-api-key': apiKey },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  });

  return (await response.json()) as IPayosReply<T>;
};

/** Create a payment link (15-minute QR). Throws when PayOS is unreachable or refuses. */
export const createPayosLink = async (
  input: ICreateLinkFields & { expiresAt: number; itemName: string }
): Promise<IPayosLink> => {
  if (isPaymentMock()) return { checkoutUrl: null, paymentLinkId: null, transfer: null };

  const { expiresAt, itemName, ...signed } = input;
  const reply = await request<Record<string, string | undefined>>('/v2/payment-requests', {
    method: 'POST',
    body: JSON.stringify({
      ...signed,
      expiredAt: expiresAt,
      items: [{ name: itemName, quantity: 1, price: input.amount }],
      signature: signCreate(keys().checksum, signed),
    }),
  });
  const { data } = reply;

  if (reply.code !== '00' || !data?.checkoutUrl) throw new Error(`PayOS refused the payment link (${reply.code})`);

  return {
    checkoutUrl: data.checkoutUrl,
    paymentLinkId: data.paymentLinkId ?? null,
    transfer: {
      qrCode: data.qrCode ?? '',
      bin: data.bin ?? '',
      accountNumber: data.accountNumber ?? '',
      accountName: data.accountName ?? '',
      // PayOS may add its own prefix: the payer must transfer exactly this text.
      description: data.description || input.description,
    },
  };
};

/** What PayOS knows about an order, or `null` when it cannot answer (or payments are simulated). */
export const getPayosStatus = async (orderCode: number): Promise<IPayosStatus | null> => {
  if (!isPayosConfigured()) return null;

  try {
    const { code, data } = await request<{
      status?: string;
      amountPaid?: unknown;
      transactions?: { reference?: string }[];
    }>(`/v2/payment-requests/${orderCode}`);

    if (code !== '00' || !data?.status) return null;

    return { status: data.status, amountPaid: data.amountPaid, reference: data.transactions?.[0]?.reference ?? null };
  } catch {
    return null;
  }
};

/** Cancel a payment link. Returns whether the link can no longer be paid. */
export const cancelPayosLink = async (orderCode: number, reason: string): Promise<boolean> => {
  if (!isPayosConfigured()) return true;

  // A failure here is harmless to most callers: the next status check settles whatever really happened.
  const reply = await request(`/v2/payment-requests/${orderCode}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ cancellationReason: reason }),
  }).catch(() => null);

  if (reply?.code === '00') return true;

  // Refused: fine when the link was already cancelled or has expired.
  const status = (await getPayosStatus(orderCode))?.status;

  return status === 'CANCELLED' || status === 'EXPIRED';
};

/** Verify a webhook body. Returns `null` on a bad signature. */
export const parsePayosWebhook = (body: unknown): { orderCode: number; success: boolean } | null => {
  const payload = (body ?? {}) as { code?: unknown; data?: unknown; signature?: unknown };
  const { data, signature } = payload;

  if (!data || typeof data !== 'object' || typeof signature !== 'string' || !signature) return null;

  const fields = data as Record<string, unknown>;

  if (!sameSignature(signData(keys().checksum, fields), signature)) return null;

  const orderCode = Number(fields.orderCode);

  return {
    orderCode,
    success: payload.code === '00' && fields.code === '00' && Number.isSafeInteger(orderCode) && orderCode > 0,
  };
};
