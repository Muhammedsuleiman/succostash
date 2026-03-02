import { verifyWhopWebhookSignature } from '@/lib/whop/webhooks';
import { processWebhookEvent } from '@/lib/whop/process-webhook';

const HARDCODED_WEBHOOK_SECRET = 'ws_d37ce7625314e341e0263cbe27693ce704ccf642908e35b3b3506a62152d4ad8';

export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('whop-signature') ?? req.headers.get('x-whop-signature') ?? '';

  const isValid = verifyWhopWebhookSignature({
    payload: body,
    signature,
    secret: HARDCODED_WEBHOOK_SECRET,
  });

  if (!isValid) return new Response('Unauthorized', { status: 401 });

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(body);
  } catch {
    return new Response('Bad Request', { status: 400 });
  }

  try {
    await processWebhookEvent(event);
  } catch (err) {
    console.error('[Webhook] Processing failed:', err);
    return new Response('Processing failed', { status: 500 });
  }

  return new Response('OK', { status: 200 });
}
