import { verifyWhopWebhookSignature } from '@/lib/whop/webhooks';
import { processWebhookEvent } from '@/lib/whop/process-webhook';

export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('whop-signature') ?? req.headers.get('x-whop-signature') ?? '';

  const isValid = verifyWhopWebhookSignature({
    payload: body,
    signature,
    secret: process.env.WHOP_WEBHOOK_SECRET!,
  });

  if (!isValid) return new Response('Unauthorized', { status: 401 });

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(body);
  } catch {
    return new Response('Bad Request', { status: 400 });
  }

  processWebhookEvent(event).catch(console.error);
  return new Response('OK', { status: 200 });
}
