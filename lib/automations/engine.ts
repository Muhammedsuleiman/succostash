import {
  getActiveAutomationsByCompanyId,
  insertIntervention,
  getMemberById,
  getHealthScoreByMemberId,
} from '@/lib/db/queries';
import { sendEmail, renderReengagementBody } from '@/lib/email/send';
import { insertAlert } from '@/lib/db/queries';

const COOLDOWN_MS = 48 * 60 * 60 * 1000;

export async function runAutomationEngineForMember(
  companyId: string,
  memberId: string
): Promise<void> {
  const [member, health, rules] = await Promise.all([
    getMemberById(memberId),
    getHealthScoreByMemberId(memberId),
    getActiveAutomationsByCompanyId(companyId),
  ]);
  if (!member || !health) return;
  for (const rule of rules) {
    const triggered = evaluateTrigger(rule, member, health);
    if (!triggered) continue;
    const lastRun = await getLastInterventionForRule(rule.id, memberId);
    if (lastRun && Date.now() - lastRun.getTime() < COOLDOWN_MS) continue;
    await executeAction(rule, member, health);
    await insertIntervention({
      memberId,
      companyId,
      automationId: rule.id,
      type: rule.actionType === 'send_email' ? 'automated_email' : rule.actionType,
      payload: rule.actionPayload as Record<string, unknown>,
      outcome: 'sent',
    });
  }
}

function evaluateTrigger(
  rule: { triggerType: string; triggerValue: unknown },
  member: { renewalDate: Date | null; lastSeenAt: Date | null },
  health: { score: number; tier: string }
): boolean {
  const v = (rule.triggerValue as Record<string, unknown>) ?? {};
  switch (rule.triggerType) {
    case 'score_below':
      return health.score < ((v.threshold as number) ?? 40);
    case 'tier_change':
      return health.tier === (v.tier as string);
    case 'days_inactive': {
      const days = (v.days as number) ?? 7;
      const last = member.lastSeenAt ?? member.renewalDate;
      if (!last) return true;
      return (Date.now() - last.getTime()) / 86400000 >= days;
    }
    case 'payment_failed':
      return false;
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
  const { db } = await import('@/lib/db/index');
  const { interventions } = await import('@/lib/db/schema');
  const { eq, and, desc } = await import('drizzle-orm');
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
  const payload = (rule.actionPayload as Record<string, string>) ?? {};
  switch (rule.actionType) {
    case 'send_email':
      if (member.email) {
        const subject = (payload.subject ?? 'We miss you').replace(
          /\{\{member_name\}\}/gi,
          member.name ?? 'Member'
        );
        const body = renderReengagementBody({
          memberName: member.name ?? 'Member',
          score: health.score,
          customBody: payload.body,
        });
        await sendEmail({ to: member.email, subject, html: body });
      }
      break;
    case 'creator_alert':
      await insertAlert({
        memberId: member.id,
        companyId: member.companyId,
        alertType: 'automation',
        message: `Automation "${rule.name}" triggered for member`,
      });
      break;
    case 'flag_member':
      break;
    default:
      break;
  }
}
