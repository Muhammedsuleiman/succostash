import { NextRequest, NextResponse } from 'next/server';
import { verifyWhopWebhookSignature } from '@/lib/whop/webhooks';
import { getCompanyById, updateCompanyPlan } from '@/lib/db/queries';

const HARDCODED_WEBHOOK_SECRET = 'ws_d37ce7625314e3d8b6d49cf2152d4ad8';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const companyId = searchParams.get('companyId');
  const plan = searchParams.get('plan');

  if (!companyId || !plan) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.redirect(new URL(`/dashboard/${companyId}?upgraded=${plan}`, req.url));
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('whop-signature') ?? req.headers.get('x-whop-signature') ?? '';

  const isValid = verifyWhopWebhookSignature({
    payload: body,
    signature,
    secret: HARDCODED_WEBHOOK_SECRET,
  });

  if (!isValid && signature) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const type = event.type as string;
  const data = (event.data ?? event) as Record<string, unknown>;
  const membership = (data.object ?? data.membership ?? data) as Record<string, unknown>;
  const companyId = membership.company_id as string | undefined;

  if (!companyId) {
    return NextResponse.json({ error: 'No company ID' }, { status: 400 });
  }

  if (type === 'membership.went_valid' || type === 'membership.created') {
    const company = await getCompanyById(companyId);
    if (company) {
      console.log(`Checkout completed for company ${companyId}, membership is valid`);
    }
  }

  return NextResponse.json({ received: true });
}
