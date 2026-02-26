'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  ReferenceLine,
  Tooltip,
  Area,
  ComposedChart,
} from 'recharts';

export interface MemberTimelineChartProps {
  data: { date: string; score: number; tier: string }[];
}

export function MemberTimelineChart({ data }: MemberTimelineChartProps) {
  if (data.length === 0) return <p className="text-sm text-muted-foreground py-4">No history yet.</p>;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <ComposedChart data={data}>
        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
        <ReferenceLine y={60} stroke="#EAB308" strokeDasharray="2 2" />
        <ReferenceLine y={40} stroke="#F97316" strokeDasharray="2 2" />
        <Tooltip formatter={(value: number) => [value, 'Score']} />
        <Area
          type="monotone"
          dataKey="score"
          fill="hsl(var(--primary) / 0.2)"
          stroke="hsl(var(--primary))"
          strokeWidth={2}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
