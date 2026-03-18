import { headers } from 'next/headers';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
import { db } from '@/lib/db/index';
import { automations } from '@/lib/db/schema';
import { isValidTriggerType, isValidActionType } from '@/lib/automations/engine';
import { getCompanyById, getAutomationsByCompanyId } from '@/lib/db/queries';
import { PLANS } from '@/lib/plans';
import type { PlanKey } from '@/lib/plans';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ companyId: string }> }
) {
  const { companyId } = await params;
  const headersList = await headers();
  try {
    const rawToken = headersList.get('x-whop-user-token') ?? '';
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const headersWithToken = new Headers();
    headersWithToken.set('x-whop-user-token', sanitizedToken);
    const { userId } = await whopSdk.verifyUserToken(headersWithToken);
    const access = await checkUserAccess(userId, companyId);
    if (!access.has_access || access.access_level !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { name, triggerType, triggerValue, actionType, actionPayload } = body;

    if (!name || !triggerType || !actionType) {
      return Response.json(
        { error: 'name, triggerType, and actionType are required' },
        { status: 400 }
      );
    }

    if (!isValidTriggerType(triggerType)) {
      return Response.json({ error: `Invalid triggerType: ${triggerType}` }, { status: 400 });
    }
    if (!isValidActionType(actionType)) {
      return Response.json({ error: `Invalid actionType: ${actionType}` }, { status: 400 });
    }

    const company = await getCompanyById(companyId);
    if (!company) {
      return Response.json({ error: 'Company not found' }, { status: 404 });
    }

    // Enforce plan-level automation rule limits
    const plan = (company.plan ?? 'free') as PlanKey;
    const limit = PLANS[plan]?.automationRules ?? 0;
    if (limit !== 999) {
      const existing = await getAutomationsByCompanyId(companyId);
      if (existing.length >= limit) {
        return Response.json(
          {
            error: `Your ${PLANS[plan].name} plan supports up to ${limit} automation rule${limit === 1 ? '' : 's'}. Upgrade to add more.`,
            code: 'PLAN_LIMIT_EXCEEDED',
          },
          { status: 402 }
        );
      }
    }

    const [row] = await db
      .insert(automations)
      .values({
        companyId,
        name,
        triggerType,
        triggerValue: triggerValue ?? {},
        actionType,
        actionPayload: actionPayload ?? {},
        isActive: true,
      })
      .returning();

    return Response.json({ automation: row });
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
