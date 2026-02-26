export function getTenureMultiplier(tenureDays: number): number {
  if (tenureDays <= 7) return 0.5;
  if (tenureDays <= 30) return 1.5;
  if (tenureDays <= 90) return 1.2;
  return 1.0;
}
