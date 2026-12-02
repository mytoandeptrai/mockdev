import { handlePayosWebhook } from '@/lib/server/billing/orders';
import { createApiErrorResponse } from '@/utils/api-error';

/** PayOS payment notification. Authenticated by its signature, not by a session. */
export async function POST(req: Request) {
  try {
    await handlePayosWebhook(await req.json().catch(() => null));

    return Response.json({ success: true });
  } catch (error) {
    return createApiErrorResponse(error, 'Webhook failed');
  }
}
