import type { MemberSignals } from '@/types';
import { getTenureMultiplier } from './lifecycle';

const ROLLING_DAYS = 14;
const FREQUENCY_DAYS = 7;
const BASELINE_DAYS_START = 8;
const BASELINE_DAYS_END = 30;
const SURVEY_DAYS = 30;

export interface EventRow {
  eventType: string;
  occurredAt: Date;
  metadata?: Record<string, unknown>;
}

export interface SurveyRow {
  score: number | null;
  sentAt: Date;
}

export function extractLoginSignal(events: EventRow[], _memberCreatedAt: Date): number {
  const from = new Date();
  from.setDate(from.getDate() - ROLLING_DAYS);
  const activeDays = new Set<string>();
  for (const e of events) {
    if (e.occurredAt >= from) {
      activeDays.add(e.occurredAt.toISOString().slice(0, 10));
    }
  }
  const score = (activeDays.size / ROLLING_DAYS) * 100;
  return Math.max(0, Math.min(100, Math.round(score * 10) / 10));
}

export function extractPaymentSignal(events: EventRow[]): number {
  const paymentEvents = events
    .filter(
      (e) =>
        e.eventType === 'payment.succeeded' ||
        e.eventType === 'payment.failed' ||
        e.eventType === 'payment.pending'
    )
    .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime())
    .slice(0, 2);
  if (paymentEvents.length === 0) return 60;
  const succeeded = paymentEvents.filter((e) => e.eventType === 'payment.succeeded').length;
  const failed = paymentEvents.filter((e) => e.eventType === 'payment.failed').length;
  const pending = paymentEvents.filter((e) => e.eventType === 'payment.pending').length;
  if (failed > 0 && paymentEvents[0].eventType === 'payment.failed') return 10;
  if (succeeded === 2) return 100;
  if (succeeded === 1 && (pending === 1 || failed === 0)) return 70;
  if (succeeded === 1 && failed === 1) return 40;
  return 50;
}

export function extractFrequencySignal(
  events: EventRow[],
  tenureDays: number
): number {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - FREQUENCY_DAYS);
  const currentWeekCount = events.filter(
    (e) => e.occurredAt >= weekStart && e.occurredAt <= now
  ).length;
  let baseline: number;
  if (tenureDays < BASELINE_DAYS_START) {
    baseline = 3;
  } else {
    const baselineStart = new Date(now);
    baselineStart.setDate(baselineStart.getDate() - Math.min(tenureDays, BASELINE_DAYS_END));
    const baselineEnd = new Date(baselineStart);
    baselineEnd.setDate(baselineEnd.getDate() + (BASELINE_DAYS_END - BASELINE_DAYS_START));
    const baselineEvents = events.filter(
      (e) => e.occurredAt >= baselineStart && e.occurredAt <= baselineEnd
    );
    const weeksInBaseline = Math.max(1, (BASELINE_DAYS_END - BASELINE_DAYS_START) / 7);
    baseline = baselineEvents.length / weeksInBaseline;
  }
  if (baseline <= 0) return 100;
  const score = Math.min(100, (currentWeekCount / baseline) * 100);
  return Math.round(score * 10) / 10;
}

export function extractSentimentSignal(survey: SurveyRow | null): number {
  if (!survey || survey.score == null) return 50;
  const map: Record<number, number> = { 1: 0, 2: 30, 3: 60, 4: 80, 5: 100 };
  return map[survey.score] ?? 50;
}

export function extractPaymentPenalty(
  events: EventRow[],
  cancelAtPeriodEnd: boolean
): number {
  const from = new Date();
  from.setDate(from.getDate() - 60);
  const failedCount = events.filter(
    (e) => e.eventType === 'payment.failed' && e.occurredAt >= from
  ).length;
  let penalty = 0;
  if (failedCount >= 2) penalty += 12;
  else if (failedCount === 1) penalty += 5;
  if (cancelAtPeriodEnd) penalty += 8;
  return penalty;
}

export function buildMemberSignals(params: {
  events: EventRow[];
  survey: SurveyRow | null;
  tenureDays: number;
  cancelAtPeriodEnd: boolean;
  memberCreatedAt: Date;
  previousScore?: number;
}): MemberSignals {
  const {
    events,
    survey,
    tenureDays,
    cancelAtPeriodEnd,
    memberCreatedAt,
    previousScore,
  } = params;
  return {
    loginSignal: extractLoginSignal(events, memberCreatedAt),
    paymentSignal: extractPaymentSignal(events),
    frequencySignal: extractFrequencySignal(events, tenureDays),
    sentimentSignal: extractSentimentSignal(survey),
    tenureMultiplier: getTenureMultiplier(tenureDays),
    paymentPenalty: extractPaymentPenalty(events, cancelAtPeriodEnd),
    previousScore,
  };
}
