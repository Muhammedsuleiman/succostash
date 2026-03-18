import { eq, and, desc } from 'drizzle-orm';
import { db } from '@/lib/db/index';
import { interventions } from '@/lib/db/schema';
import {
  getActiveAutomationsByCompanyId,
  insertIntervention,
  getMemberById,
  getHealthScoreByMemberId,
  getActivityEventsByMemberIdInRange,
} from '@/lib/db/queries';
import { createAlert } from '@/lib/notifications';

const COOLDOWN_MS = 48 * 60 * 60 * 1000;

const VALID_TRIGGER_TYPES = ['score_below', 'tier_is', 'days_inactive', 'payment_failed', 'renewal_approaching'] as const;
const VALID_ACTION_TYPES = ['creator_alert', 'flag_member'] as const;

export function isValidTriggerType(t: string): boolean {
  return (VALID_TRIGGER_TYPES as readonly string[]).includes(t);
}

export function isValidActionType(t: string): boolean {
  return (VALID_ACTION_TYPES as readonly string[]).includes(t);
}

export async function runAutomationEngineForMember(
  companyId: string,
  memberId: string
): Promise<void> {
  const now = new Date();
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400000);

  const [member, health, rules, recentEvents] = await Promise.all([
    getMemberById(memberId),
    getHealthScoreByMemberId(memberId),
    getActiveAutomationsByCompanyId(companyId),
    getActivityEventsByMemberIdInRange(memberId, fourteenDaysAgo, now),
  ]);
  if (!member || !health) return;

  const hasRecentPaymentFailure = recentEvents.some(
    (e) => e.eventType === 'payment_failed'
  );

  for (const rule of rules) {
    const triggered = evaluateTrigger(rule, member, health, { hasRecentPaymentFailure });
    if (!triggered) continue;
    const lastRun = await getLastInterventionForRule(rule.id, memberId);
    if (lastRun && Date.now() - lastRun.getTime() < COOLDOWN_MS) continue;

    try {
      await executeAction(rule, member, health);
      await insertIntervention({
        memberId,
        companyId,
        automationId: rule.id,
        type: rule.actionType,
        payload: rule.actionPayload as Record<string, unknown>,
        outcome: 'sent',
      });
    } catch (err) {
      console.error(`[Automation] Rule "${rule.name}" failed for member ${memberId}:`, err);
      await insertIntervention({
        memberId,
        companyId,
        automationId: rule.id,
        type: rule.actionType,
        payload: rule.actionPayload as Record<string, unknown>,
        outcome: 'failed',
      });
    }
  }
}

function evaluateTrigger(
  rule: { triggerType: string; triggerValue: unknown },
  member: { renewalDate: Date | null; lastSeenAt: Date | null },
  health: { score: number; tier: string },
  context: { hasRecentPaymentFailure: boolean }
): boolean {
  const v = (rule.triggerValue as Record<string, unknown>) ?? {};
  switch (rule.triggerType) {
    case 'score_below':
      return health.score < ((v.threshold as number) ?? 40);
    // "tier_is" checks if member's current tier matches — renamed from misleading "tier_change"
    case 'tier_is':
    case 'tier_change': // backwards compat for existing rules
      return health.tier === (v.tier as string);
    case 'days_inactive': {
      const days = (v.days as number) ?? 7;
      const last = member.lastSeenAt ?? member.renewalDate;
      if (!last) return true;
      return (Date.now() - last.getTime()) / 86400000 >= days;
    }
    case 'payment_failed':
      return context.hasRecentPaymentFailure;
    case 'renewal_approaching': {
      const days = (v.days as number) ?? 7;
      if (!member.renewalDate) return false;
      const diff = (member.renewalDate.getTime() - Date.now()) / 86400000;
      return diff >= 0 && diff <= days;
    }
    default:
      return false;
  }
}

async function getLastInterventionForRule(
  automationId: string,
  memberId: string
): Promise<Date | null> {
  const [row] = await db
    .select()
    .from(interventions)
    .where(
      and(
        eq(interventions.automationId, automationId),
        eq(interventions.memberId, memberId)
      )
    )
    .orderBy(desc(interventions.createdAt))
    .limit(1);
  return row?.createdAt ?? null;
}

async function executeAction(
  rule: {
    actionType: string;
    actionPayload: unknown;
    name: string;
  },
  member: { id: string; companyId: string; name: string | null; email: string | null },
  health: { score: number }
): Promise<void> {
  switch (rule.actionType) {
    case 'creator_alert':
      await createAlert({
        memberId: member.id,
        companyId: member.companyId,
        alertType: 'automation',
        message: `Automation "${rule.name}" triggered for member`,
      });
      break;
    case 'flag_member':
      await import('@/lib/db/queries').then(({ updateMember }) =>
        updateMember(member.id, { status: 'flagged' })
      );
      break;
    default:
      break;
  }
}
