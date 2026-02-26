'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const TIER_COLORS: Record<string, string> = {
  healthy: '#22C55E',
  stable: '#2563EB',
  at_risk: '#EAB308',
  high_risk: '#F97316',
  critical: '#EF4444',
};

export interface TierCount {
  tier: string;
  count: number;
}

export interface HealthDonutChartProps {
  data: TierCount[];
  averageScore: number;
}

export function HealthDonutChart({ data, averageScore }: HealthDonutChartProps) {
  const total = data.reduce((s, d) => s + d.count, 0);
  const chartData = data.map((d) => ({
    name: d.tier.replace('_', ' '),
    value: d.count,
    color: TIER_COLORS[d.tier] ?? TIER_COLORS.stable,
  }));

  return (
    <div className="space-y-2">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={2}
            dataKey="value"
          >
            {chartData.map((entry, i) => (
              <Cell key={i} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, _name: string, props: { payload?: { name: string } }) => {
              const pct = total ? ((value / total) * 100).toFixed(1) : '0';
              return [`${value} (${pct}%)`, props.payload?.name ?? ''];
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex flex-col items-center -mt-8">
        <span className="text-2xl font-semibold">{averageScore.toFixed(1)}</span>
        <span className="text-xs text-muted-foreground">avg score</span>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center text-xs">
        {chartData.map((d) => (
          <span key={d.name} style={{ color: d.color }}>
            {d.name}: {d.value}
          </span>
        ))}
      </div>
    </div>
  );
}
