import { getMemberById, getHealthScoreByMemberId } from '@/lib/db/queries';
import { getActivityEventsByMemberIdInRange } from '@/lib/db/queries';
import { getLatestSurveyByMemberId } from '@/lib/db/queries';
import { buildMemberSignals } from './signals';
import { calculateHealthScore } from './calculator';
import { upsertHealthScore, insertScoreHistory } from '@/lib/db/queries';
import { createAlert } from '@/lib/notifications';
import { runAutomationEngineForMember } from '@/lib/automations/engine';

const ROLLING_DAYS = 14;
const SURVEY_DAYS = 30;

export async function recalculateMemberScore(memberId: string): Promise<void> {
  const member = await getMemberById(memberId);
  if (!member || member.manualOverride) return;
  const from = new Date();
  from.setDate(from.getDate() - ROLLING_DAYS);
  const to = new Date();
  const events = await getActivityEventsByMemberIdInRange(memberId, from, to);
  const survey = await getLatestSurveyByMemberId(memberId, SURVEY_DAYS);
  const eventRows = events.map((e) => ({
    eventType: e.eventType,
    occurredAt: e.occurredAt,
    metadata: (e.metadata as Record<string, unknown>) ?? {},
  }));
  const signals = buildMemberSignals({
    events: eventRows,
    survey: survey ? { score: survey.score, sentAt: survey.sentAt } : null,
    tenureDays: member.tenureDays,
    cancelAtPeriodEnd: member.cancelAtPeriodEnd ?? false,
  });
  const current = await getHealthScoreByMemberId(memberId);
  if (current) signals.previousScore = current.score;
  const result = calculateHealthScore(signals);
  await upsertHealthScore({
    memberId,
    companyId: member.companyId,
    score: result.score,
    tier: result.tier,
    loginSignal: result.loginSignal,
    paymentSignal: result.paymentSignal,
    frequencySignal: result.frequencySignal,
    sentimentSignal: result.sentimentSignal,
    tenureMultiplier: result.tenureMultiplier,
    paymentPenalty: result.paymentPenalty,
    previousScore: result.score - result.scoreDelta,
    scoreDelta: result.scoreDelta,
  });
  const midnight = new Date();
  midnight.setUTCHours(0, 0, 0, 0);
  await insertScoreHistory({
    memberId,
    companyId: member.companyId,
    score: result.score,
    tier: result.tier,
    recordedAt: midnight,
  });
  if (current && current.tier !== result.tier) {
    await createAlert({
      memberId,
      companyId: member.companyId,
      alertType: 'tier_change',
      fromTier: current.tier,
      toTier: result.tier,
      message: `Member moved from ${current.tier} to ${result.tier}`,
    });
  }
  try {
    await runAutomationEngineForMember(member.companyId, memberId);
  } catch (err) {
    // Automation errors must never fail a score write — log and continue.
    console.error(`[Scoring] Automation engine failed for member ${memberId}:`, err);
  }
}
