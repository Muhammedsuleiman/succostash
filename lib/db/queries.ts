import { eq, and, desc, sql, gte, lte } from 'drizzle-orm';
import { db } from './index';
import {
  companies,
  members,
  activityEvents,
  healthScores,
  scoreHistory,
  alerts,
  automations,
  interventions,
  surveys,
} from './schema';

export async function getCompanyById(id: string) {
  const [row] = await db.select().from(companies).where(eq(companies.id, id));
  return row ?? null;
}

export async function upsertCompany(data: {
  id: string;
  name: string;
  plan?: string;
  memberLimit?: number;
  settings?: Record<string, unknown>;
  onboardingCompleted?: boolean;
}) {
  await db
    .insert(companies)
    .values({
      id: data.id,
      name: data.name,
      plan: data.plan ?? 'free',
      memberLimit: data.memberLimit ?? 200,
      settings: data.settings ?? {},
      onboardingCompleted: data.onboardingCompleted ?? false,
    })
    .onConflictDoUpdate({
      target: companies.id,
      set: {
        name: data.name,
        plan: data.plan ?? companies.plan,
        memberLimit: data.memberLimit ?? companies.memberLimit,
        settings: data.settings ?? companies.settings,
        ...(data.onboardingCompleted !== undefined
          ? { onboardingCompleted: data.onboardingCompleted }
          : {}),
      },
    });
  return getCompanyById(data.id);
}

export async function updateCompanyLastSync(companyId: string) {
  await db
    .update(companies)
    .set({ lastSyncAt: new Date() })
    .where(eq(companies.id, companyId));
}

export async function updateCompanyPlan(companyId: string, plan: string) {
  await db
    .update(companies)
    .set({ plan })
    .where(eq(companies.id, companyId));
}

/**
 * Update the seller's keepr subscription status.
 * Values: 'active' | 'trialing' | 'past_due' | 'expired' | 'canceled'
 */
export async function updateCompanySubscriptionStatus(
  companyId: string,
  subscriptionStatus: string
) {
  await db
    .update(companies)
    .set({ subscriptionStatus })
    .where(eq(companies.id, companyId));
}

export async function getMembersByCompanyId(companyId: string, limit?: number) {
  const q = db
    .select()
    .from(members)
    .where(eq(members.companyId, companyId))
    .orderBy(desc(members.updatedAt));
  if (limit) return q.limit(limit);
  return q;
}

export async function getMembersByCompanyIdPaginated(
  companyId: string,
  opts: { limit: number; offset: number }
) {
  return db
    .select()
    .from(members)
    .where(eq(members.companyId, companyId))
    .orderBy(desc(members.updatedAt))
    .limit(opts.limit)
    .offset(opts.offset);
}

export async function getMemberById(memberId: string) {
  const [row] = await db.select().from(members).where(eq(members.id, memberId));
  return row ?? null;
}

export async function getMemberByWhopUserAndCompany(
  whopUserId: string,
  companyId: string
) {
  const [row] = await db
    .select()
    .from(members)
    .where(
      and(
        eq(members.whopUserId, whopUserId),
        eq(members.companyId, companyId)
      )
    );
  return row ?? null;
}

export async function upsertMember(data: {
  companyId: string;
  whopUserId: string;
  whopMembershipId: string;
  whopPlanId?: string;
  username?: string;
  email?: string;
  name?: string;
  status?: string;
  joinedAt: Date;
  renewalDate?: Date;
  cancelAtPeriodEnd?: boolean;
  tenureDays?: number;
}) {
  const [existing] = await db
    .select()
    .from(members)
    .where(
      and(
        eq(members.whopUserId, data.whopUserId),
        eq(members.companyId, data.companyId)
      )
    );
  const payload = {
    companyId: data.companyId,
    whopUserId: data.whopUserId,
    whopMembershipId: data.whopMembershipId,
    whopPlanId: data.whopPlanId,
    username: data.username,
    email: data.email,
    name: data.name,
    status: data.status ?? 'active',
    joinedAt: data.joinedAt,
    renewalDate: data.renewalDate,
    cancelAtPeriodEnd: data.cancelAtPeriodEnd ?? false,
    tenureDays: data.tenureDays ?? 0,
    updatedAt: new Date(),
  };
  if (existing) {
    await db.update(members).set(payload).where(eq(members.id, existing.id));
    return getMemberById(existing.id);
  }
  const [inserted] = await db.insert(members).values(payload).returning();
  return inserted;
}

export async function updateMember(
  memberId: string,
  data: Partial<{
    status: string;
    cancelAtPeriodEnd: boolean;
    cancelledAt: Date;
    creatorNote: string;
    manualOverride: boolean;
    lastSeenAt: Date;
  }>
) {
  await db
    .update(members)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(members.id, memberId));
  return getMemberById(memberId);
}

export async function countMembersByCompanyId(companyId: string): Promise<number> {
  const [r] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(members)
    .where(eq(members.companyId, companyId));
  return r?.count ?? 0;
}

export async function countCancellingMembers(companyId: string): Promise<number> {
  const [r] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(members)
    .where(and(eq(members.companyId, companyId), eq(members.cancelAtPeriodEnd, true)));
  return r?.count ?? 0;
}

export async function countUpcomingRenewals(companyId: string, days = 7): Promise<number> {
  const now = new Date();
  const future = new Date(now.getTime() + days * 86_400_000);
  const [r] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(members)
    .where(
      and(
        eq(members.companyId, companyId),
        eq(members.status, 'active'),
        gte(members.renewalDate, now),
        lte(members.renewalDate, future)
      )
    );
  return r?.count ?? 0;
}

export async function getActiveMembersForScoreCron(limit: number, offset: number) {
  return db
    .select()
    .from(members)
    .where(eq(members.status, 'active'))
    .limit(limit)
    .offset(offset);
}

export async function getActivityEventsByMemberId(
  memberId: string,
  limit: number,
  offset: number
) {
  return db
    .select()
    .from(activityEvents)
    .where(eq(activityEvents.memberId, memberId))
    .orderBy(desc(activityEvents.occurredAt))
    .limit(limit)
    .offset(offset);
}

export async function getActivityEventsByMemberIdInRange(
  memberId: string,
  from: Date,
  to: Date
) {
  return db
    .select()
    .from(activityEvents)
    .where(
      and(
        eq(activityEvents.memberId, memberId),
        gte(activityEvents.occurredAt, from),
        lte(activityEvents.occurredAt, to)
      )
    )
    .orderBy(activityEvents.occurredAt);
}

export async function insertActivityEvent(data: {
  memberId: string;
  companyId: string;
  eventType: string;
  eventSource?: string;
  metadata?: Record<string, unknown>;
  occurredAt: Date;
}) {
  const [row] = await db.insert(activityEvents).values(data).returning();
  return row;
}

export async function getHealthScoreByMemberId(memberId: string) {
  const [row] = await db
    .select()
    .from(healthScores)
    .where(eq(healthScores.memberId, memberId));
  return row ?? null;
}

export async function upsertHealthScore(data: {
  memberId: string;
  companyId: string;
  score: number;
  tier: string;
  loginSignal?: number;
  paymentSignal?: number;
  frequencySignal?: number;
  sentimentSignal?: number;
  tenureMultiplier?: number;
  paymentPenalty?: number;
  previousScore?: number;
  scoreDelta?: number;
}) {
  await db
    .insert(healthScores)
    .values(data)
    .onConflictDoUpdate({
      target: healthScores.memberId,
      set: {
        score: data.score,
        tier: data.tier,
        loginSignal: data.loginSignal,
        paymentSignal: data.paymentSignal,
        frequencySignal: data.frequencySignal,
        sentimentSignal: data.sentimentSignal,
        tenureMultiplier: data.tenureMultiplier,
        paymentPenalty: data.paymentPenalty,
        previousScore: data.previousScore,
        scoreDelta: data.scoreDelta,
        calculatedAt: new Date(),
      },
    });
  return getHealthScoreByMemberId(data.memberId);
}

export async function insertScoreHistory(data: {
  memberId: string;
  companyId: string;
  score: number;
  tier: string;
  recordedAt: Date;
}) {
  await db.insert(scoreHistory).values(data);
}

export async function getScoreHistoryByMemberId(
  memberId: string,
  days: number = 30
) {
  const from = new Date();
  from.setDate(from.getDate() - days);
  from.setHours(0, 0, 0, 0);
  return db
    .select()
    .from(scoreHistory)
    .where(
      and(
        eq(scoreHistory.memberId, memberId),
        gte(scoreHistory.recordedAt, from)
      )
    )
    .orderBy(scoreHistory.recordedAt);
}

export async function getAlertsByCompanyId(
  companyId: string,
  options?: { unreadOnly?: boolean; limit?: number }
) {
  const conditions = options?.unreadOnly
    ? and(eq(alerts.companyId, companyId), eq(alerts.isRead, false))
    : eq(alerts.companyId, companyId);
  return db
    .select()
    .from(alerts)
    .where(conditions)
    .orderBy(desc(alerts.createdAt))
    .limit(options?.limit ?? 50);
}

export async function getUnreadAlertsByCompanyId(companyId: string, limit: number = 10) {
  return db
    .select()
    .from(alerts)
    .where(and(eq(alerts.companyId, companyId), eq(alerts.isRead, false)))
    .orderBy(desc(alerts.createdAt))
    .limit(limit);
}

export async function insertAlert(data: {
  memberId: string;
  companyId: string;
  alertType: string;
  fromTier?: string;
  toTier?: string;
  message: string;
}) {
  const [row] = await db.insert(alerts).values(data).returning();
  return row;
}

export async function markAlertsReadByCompanyId(companyId: string) {
  await db
    .update(alerts)
    .set({ isRead: true })
    .where(eq(alerts.companyId, companyId));
}

export async function getAutomationsByCompanyId(companyId: string) {
  return db
    .select()
    .from(automations)
    .where(eq(automations.companyId, companyId))
    .orderBy(automations.createdAt);
}

export async function getActiveAutomationsByCompanyId(companyId: string) {
  return db
    .select()
    .from(automations)
    .where(
      and(
        eq(automations.companyId, companyId),
        eq(automations.isActive, true)
      )
    );
}

export async function insertIntervention(data: {
  memberId: string;
  companyId: string;
  automationId?: string;
  type: string;
  payload?: Record<string, unknown>;
  outcome?: string;
}) {
  const [row] = await db.insert(interventions).values(data).returning();
  return row;
}

export async function getInterventionsByMemberId(memberId: string) {
  return db
    .select()
    .from(interventions)
    .where(eq(interventions.memberId, memberId))
    .orderBy(desc(interventions.createdAt));
}

export async function getLatestSurveyByMemberId(memberId: string, withinDays: number = 30) {
  const from = new Date();
  from.setDate(from.getDate() - withinDays);
  const [row] = await db
    .select()
    .from(surveys)
    .where(
      and(
        eq(surveys.memberId, memberId),
        gte(surveys.sentAt, from)
      )
    )
    .orderBy(desc(surveys.sentAt))
    .limit(1);
  return row ?? null;
}

export async function upsertSurveyResponse(
  memberId: string,
  companyId: string,
  score: number,
  comment?: string
) {
  const [row] = await db
    .insert(surveys)
    .values({
      memberId,
      companyId,
      score,
      comment,
      respondedAt: new Date(),
    })
    .returning();
  return row;
}
