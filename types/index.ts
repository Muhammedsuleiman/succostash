export type HealthTier = 'healthy' | 'stable' | 'at_risk' | 'high_risk' | 'critical';

export interface MemberSignals {
  loginSignal: number;
  paymentSignal: number;
  frequencySignal: number;
  sentimentSignal: number;
  tenureMultiplier: number;
  paymentPenalty: number;
  previousScore?: number;
}

export interface HealthScoreResult {
  score: number;
  tier: HealthTier;
  loginSignal: number;
  paymentSignal: number;
  frequencySignal: number;
  sentimentSignal: number;
  tenureMultiplier: number;
  paymentPenalty: number;
  scoreDelta: number;
}

export type AlertType =
  | 'tier_change'
  | 'score_drop_20'
  | 'payment_failed'
  | 'cancel_at_period_end'
  | 'renewal_approaching';

export type AutomationTriggerType =
  | 'score_below'
  | 'tier_change'
  | 'days_inactive'
  | 'payment_failed'
  | 'renewal_approaching';

export type AutomationActionType = 'send_email' | 'creator_alert' | 'flag_member';
