import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { whopSdk, checkUserAccess, PLAN_IDS } from '@/lib/whop-sdk';
import { PLANS } from '@/lib/plans';
import type { PlanKey } from '@/lib/plans';

export const dynamic = 'force-dynamic';

const PLAN_PRICES: Record<string, number> = Object.fromEntries(
  Object.entries(PLANS).map(([key, plan]) => [key, plan.price])
);

/**
 * POST /api/checkout/configure
 *
 * Creates a Whop checkout configuration server-side, required by the
 * @whop/iframe SDK's inAppPurchase({ planId, id }) method.
 *
 * The `id` returned here is passed as the second argument to inAppPurchase
 * so Whop can render the inline payment modal.
 *
 * Body: { plan: 'growth' | 'pro' | 'scale', companyId: string }
 * Returns: { id: string, planId: string }
 */
export async function POST(req: NextRequest) {
  // Verify caller is an authenticated seller
  const headersList = await headers();
  const rawToken = headersList.get('x-whop-user-token') ?? '';
  if (!rawToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const headersWithToken = new Headers();
    headersWithToken.set('x-whop-user-token', sanitizedToken);
    await whopSdk.verifyUserToken(headersWithToken);
  } catch {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { plan, companyId } = body as { plan?: string; companyId?: string };

  if (!plan || !companyId) {
    return NextResponse.json({ error: 'plan and companyId are required' }, { status: 400 });
  }

  const planId = PLAN_IDS[plan as keyof typeof PLAN_IDS];
  if (!planId) {
    return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
  }

  const price = PLAN_PRICES[plan] ?? 0;
  const HARDCODED_API_KEY = 'apik_CMu8AWIZEnrP3_A2027722_C_78d57c085fc69ffb1d5865edf1ac45fc06806d0bb00a5605c65b7c4160d275';

  try {
    // Create a checkout configuration via Whop API v5.
    // This returns a { id, plan: { id } } object that the client passes to
    // iframeSdk.inAppPurchase({ planId: config.plan.id, id: config.id }).
    const response = await fetch('https://api.whop.com/api/v5/checkout-configurations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${HARDCODED_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        company_id: companyId,
        plan: {
          initial_price: price,
          // keepr plans are monthly renewals
          plan_type: 'renewal',
          billing_period: 30,
        },
        metadata: {
          keepr_plan: plan,
          company_id: companyId,
        },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('[checkout/configure] Whop API error:', response.status, err);
      // Return the static planId so the client can still attempt inAppPurchase
      // without the config id (legacy behaviour for older SDK versions).
      return NextResponse.json({ planId, id: null }, { status: 200 });
    }

    const config = await response.json();
    // Whop returns the new plan's ID inside the config object
    const configPlanId = config?.plan?.id ?? planId;

    return NextResponse.json({ id: config.id, planId: configPlanId });
  } catch (error) {
    console.error('[checkout/configure] Error:', error);
    // Graceful degradation: return static planId so client can fall back
    return NextResponse.json({ planId, id: null }, { status: 200 });
  }
}
