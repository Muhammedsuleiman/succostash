export const PLANS = {
  free: {
    name: 'Free',
    limit: 50,
    price: 0,
    trialDays: 0,
    automationRules: 0,
    emailNotifications: false,
    csvExport: false,
    signalBreakdown: false,
    scoreHistoryDays: 7,
  },
  growth: {
    name: 'Growth',
    limit: 200,
    price: 19,
    trialDays: 7,
    automationRules: 3,
    emailNotifications: true,
    csvExport: true,
    signalBreakdown: true,
    scoreHistoryDays: 14,
  },
  pro: {
    name: 'Pro',
    limit: 1000,
    price: 30,
    trialDays: 0,
    automationRules: 999,
    emailNotifications: true,
    csvExport: true,
    signalBreakdown: true,
    scoreHistoryDays: 30,
  },
  scale: {
    name: 'Scale',
    limit: 5000,
    price: 99,
    trialDays: 0,
    automationRules: 999,
    emailNotifications: true,
    csvExport: true,
    signalBreakdown: true,
    scoreHistoryDays: 30,
  },
} as const;

export type PlanKey = keyof typeof PLANS;

export function isOverLimit(plan: PlanKey, memberCount: number): boolean {
  return memberCount > PLANS[plan].limit;
}

export function isApproachingLimit(plan: PlanKey, memberCount: number): boolean {
  return memberCount >= Math.floor(PLANS[plan].limit * 0.8) && !isOverLimit(plan, memberCount);
}

export function getNextPlan(current: PlanKey): PlanKey | null {
  const order: PlanKey[] = ['free', 'growth', 'pro', 'scale'];
  const idx = order.indexOf(current);
  return idx < order.length - 1 ? order[idx + 1] : null;
}

export function planHasFeature(plan: PlanKey, feature: keyof typeof PLANS.growth): boolean {
  return !!PLANS[plan][feature];
}
