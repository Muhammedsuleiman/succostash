export const PLANS = {
  free: { name: 'Free Trial', limit: 200, price: 0, trialDays: 0, automationRules: 0 },
  growth: { name: 'Growth', limit: 200, price: 19, trialDays: 2, automationRules: 3 },
  pro: { name: 'Pro', limit: 1000, price: 30, trialDays: 2, automationRules: 999 },
  scale: { name: 'Scale', limit: 5000, price: 99, trialDays: 2, automationRules: 999 },
} as const;

export type PlanKey = keyof typeof PLANS;

export function isOverLimit(plan: PlanKey, memberCount: number): boolean {
  return memberCount > PLANS[plan].limit;
}

export function getNextPlan(current: PlanKey): PlanKey | null {
  const order: PlanKey[] = ['free', 'growth', 'pro', 'scale'];
  const idx = order.indexOf(current);
  return idx < order.length - 1 ? order[idx + 1] : null;
}
