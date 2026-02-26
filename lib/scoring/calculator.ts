import type { HealthTier } from '@/types';
import type { MemberSignals } from '@/types';
import type { HealthScoreResult } from '@/types';

export function getTier(score: number): HealthTier {
  if (score >= 80) return 'healthy';
  if (score >= 60) return 'stable';
  if (score >= 40) return 'at_risk';
  if (score >= 20) return 'high_risk';
  return 'critical';
}

export function calculateHealthScore(signals: MemberSignals): HealthScoreResult {
  const tenureContribution = 50 * 0.1;
  const base =
    signals.loginSignal * 0.3 +
    signals.paymentSignal * 0.25 +
    signals.frequencySignal * 0.15 +
    signals.sentimentSignal * 0.15 +
    tenureContribution;
  const adjusted = base * signals.tenureMultiplier;
  const final = Math.max(
    0,
    Math.min(100, adjusted - signals.paymentPenalty)
  );
  const rounded = Math.round(final * 10) / 10;
  const previous = signals.previousScore ?? rounded;
  return {
    score: rounded,
    tier: getTier(rounded),
    loginSignal: signals.loginSignal,
    paymentSignal: signals.paymentSignal,
    frequencySignal: signals.frequencySignal,
    sentimentSignal: signals.sentimentSignal,
    tenureMultiplier: signals.tenureMultiplier,
    paymentPenalty: signals.paymentPenalty,
    scoreDelta: rounded - previous,
  };
}
