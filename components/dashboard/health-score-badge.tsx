import { cn } from '@/lib/utils';

const TIER_STYLES: Record<string, string> = {
  healthy: 'bg-[hsl(var(--health-healthy)/0.15)] text-[hsl(var(--health-healthy))]',
  stable: 'bg-[hsl(var(--health-stable)/0.15)] text-[hsl(var(--health-stable))]',
  at_risk: 'bg-[hsl(var(--health-at-risk)/0.15)] text-[hsl(var(--health-at-risk))]',
  high_risk: 'bg-[hsl(var(--health-high-risk)/0.15)] text-[hsl(var(--health-high-risk))]',
  critical: 'bg-[hsl(var(--health-critical)/0.15)] text-[hsl(var(--health-critical))]',
};

const SIZE_STYLES = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-sm px-2.5 py-1',
  lg: 'text-base px-3 py-1.5',
};

export interface HealthScoreBadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function getTier(score: number): string {
  if (score >= 80) return 'healthy';
  if (score >= 60) return 'stable';
  if (score >= 40) return 'at_risk';
  if (score >= 20) return 'high_risk';
  return 'critical';
}

export function HealthScoreBadge({
  score,
  size = 'md',
  className,
}: HealthScoreBadgeProps) {
  const tier = getTier(score);
  const style = TIER_STYLES[tier] ?? TIER_STYLES.stable;
  return (
    <span
      role="status"
      aria-label={`Health score ${score}, ${tier.replace('_', ' ')}`}
      className={cn(
        'rounded-full font-medium animate-in fade-in duration-300',
        SIZE_STYLES[size],
        style,
        className
      )}
    >
      {Math.round(score)}
    </span>
  );
}
