import { cn } from '@/lib/utils';

const TIER_LABELS: Record<string, string> = {
  healthy: 'Healthy',
  stable: 'Stable',
  at_risk: 'At Risk',
  high_risk: 'High Risk',
  critical: 'Critical',
};

const TIER_STYLES: Record<string, string> = {
  healthy: 'bg-[hsl(var(--health-healthy)/0.15)] text-[hsl(var(--health-healthy))]',
  stable: 'bg-[hsl(var(--health-stable)/0.15)] text-[hsl(var(--health-stable))]',
  at_risk: 'bg-[hsl(var(--health-at-risk)/0.15)] text-[hsl(var(--health-at-risk))]',
  high_risk: 'bg-[hsl(var(--health-high-risk)/0.15)] text-[hsl(var(--health-high-risk))]',
  critical: 'bg-[hsl(var(--health-critical)/0.15)] text-[hsl(var(--health-critical))]',
};

export interface TierBadgeProps {
  tier: string;
  className?: string;
}

export function TierBadge({ tier, className }: TierBadgeProps) {
  const label = TIER_LABELS[tier] ?? tier;
  const style = TIER_STYLES[tier] ?? TIER_STYLES.stable;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        style,
        className
      )}
      aria-label={`Status: ${label}`}
    >
      {label}
    </span>
  );
}
