import { NextRequest, NextResponse } from 'next/server';
import { getCompanyById, updateCompanyPlan } from '@/lib/db/queries';
import { verifyWhopWebhookSignature } from '@/lib/whop/webhooks';
import { PLANS } from '@/lib/plans';

export const dynamic = 'force-dynamic';

const HARDCODED_WEBHOOK_SECRET = 'ws_d37ce7625314e3d8b6d49cf2152d4ad8';

// Derive limits from the single source of truth in lib/plans.ts
const PLAN_LIMITS: Record<string, number> = Object.fromEntries(
  Object.entries(PLANS).map(([key, plan]) => [key, plan.limit])
);

// GET handler: redirect after successful checkout
// This is just a redirect — the POST webhook is the source of truth for plan updates
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const companyId = searchParams.get('companyId');
  const plan = searchParams.get('plan');

  if (!companyId || !plan) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  if (!(plan in PLANS)) {
    return NextResponse.redirect(new URL(`/dashboard/${companyId}`, req.url));
  }

  // Apply the plan update here too as a fallback, in case the webhook
  // arrives after the redirect (race condition)
  const company = await getCompanyById(companyId);
  if (company) {
    await applyPlanUpgrade(companyId, plan);
  }

  return NextResponse.redirect(
    new URL(`/dashboard/${companyId}?upgraded=${plan}`, req.url)
  );
}

// POST handler: webhook from Whop on checkout completion
// This is the source of truth — verified with signature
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

  // Reverse lookup plan ID to plan name
  const planIds: Record<string, string> = {
    growth: process.env.NEXT_PUBLIC_GROWTH_PLAN_ID || 'plan_VZbHDS5virwd6',
    pro: process.env.NEXT_PUBLIC_PRO_PLAN_ID || 'plan_DfudiETWVMafV',
    scale: process.env.NEXT_PUBLIC_SCALE_PLAN_ID || 'plan_tcaJXCxwnAjnD',
  };
  const planIdsReverse: Record<string, string> = {};
  for (const [name, id] of Object.entries(planIds)) {
    planIdsReverse[id] = name;
  }

  const resolvedPlan = planIdsReverse[planIdRaw] ?? 'growth';

  const company = await getCompanyById(companyId);
  if (company) {
    await applyPlanUpgrade(companyId, resolvedPlan);
    console.log(`[checkout] Upgraded company ${companyId} to ${resolvedPlan}`);
  }

  return NextResponse.json({ received: true });
}

async function applyPlanUpgrade(companyId: string, plan: string) {
  await updateCompanyPlan(companyId, plan);
  const { db } = await import('@/lib/db/index');
  const { companies } = await import('@/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  await db
    .update(companies)
    .set({
      memberLimit: PLAN_LIMITS[plan] ?? 200,
      onboardingCompleted: true,
    })
    .where(eq(companies.id, companyId));
}
