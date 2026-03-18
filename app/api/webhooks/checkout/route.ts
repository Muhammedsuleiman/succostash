import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getCompanyById, updateCompanyPlan, updateCompanySubscriptionStatus } from '@/lib/db/queries';
import { verifyWhopWebhookSignature } from '@/lib/whop/webhooks';
import { PLANS } from '@/lib/plans';
import { PLAN_IDS } from '@/lib/whop-sdk';
import { db } from '@/lib/db/index';
import { companies } from '@/lib/db/schema';

export const dynamic = 'force-dynamic';

const HARDCODED_WEBHOOK_SECRET = 'ws_d37ce7625314e341e0263cbe27693ce704ccf642908e35b3b3506a62152d4ad8';

// Derive limits from the single source of truth in lib/plans.ts
const PLAN_LIMITS: Record<string, number> = Object.fromEntries(
  Object.entries(PLANS).map(([key, plan]) => [key, plan.limit])
);

// Reverse lookup: plan ID → plan name
const PLAN_ID_TO_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(PLAN_IDS).map(([name, id]) => [id, name])
);

// GET handler: redirect after successful checkout
// Just redirects — the POST webhook is the sole source of truth for plan updates
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const companyId = searchParams.get('companyId');
  const plan = searchParams.get('plan');

  if (!companyId || !plan) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.redirect(
    new URL(`/dashboard/${companyId}?upgraded=${plan}`, req.url)
  );
}

// POST handler: webhook from Whop on checkout completion
export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature =
    req.headers.get('whop-signature') ??
    req.headers.get('x-whop-signature') ??
    '';

  const isValid = verifyWhopWebhookSignature({
    payload: body,
    signature,
    secret: HARDCODED_WEBHOOK_SECRET,
  });

  if (!isValid) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const data = (event.data ?? event) as Record<string, unknown>;
  const metadata = (data.metadata ?? {}) as Record<string, unknown>;
  const companyId = metadata.company_id as string | undefined;
  const planIdRaw = (data.plan_id as string) ?? (metadata.plan as string);

  if (!companyId) {
    return NextResponse.json({ error: 'No company ID in metadata' }, { status: 400 });
  }

  const resolvedPlan = PLAN_ID_TO_NAME[planIdRaw] ?? 'growth';

  const company = await getCompanyById(companyId);
  if (company) {
    await applyPlanUpgrade(companyId, resolvedPlan);
    console.log(`[checkout] Upgraded company ${companyId} to ${resolvedPlan}`);
  }

  return NextResponse.json({ received: true });
}

async function applyPlanUpgrade(companyId: string, plan: string) {
  await updateCompanyPlan(companyId, plan);
  await db
    .update(companies)
    .set({
      memberLimit: PLAN_LIMITS[plan] ?? 200,
      onboardingCompleted: true,
      subscriptionStatus: 'active',
    })
    .where(eq(companies.id, companyId));
}
