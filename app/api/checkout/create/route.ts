import { NextRequest, NextResponse } from 'next/server';
import { createCheckoutSession, PLAN_IDS } from '@/lib/whop-sdk';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { plan, companyId } = body;

    if (!plan || !companyId) {
      return NextResponse.json({ error: 'plan and companyId required' }, { status: 400 });
    }

    const planId = PLAN_IDS[plan as keyof typeof PLAN_IDS];
    if (!planId) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://redesigned-succotash-nine.vercel.app';
    const checkout = await createCheckoutSession(
      planId,
      companyId,
      `${appUrl}/api/webhooks/checkout?companyId=${companyId}&plan=${plan}`,
    );

    return NextResponse.json(checkout);
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Checkout failed' },
      { status: 500 }
    );
  }
}
