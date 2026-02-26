'use client';

import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

export interface TrendSparklineProps {
  data: { date: string; score: number }[];
}

export function TrendSparkline({ data }: TrendSparklineProps) {
  if (data.length === 0) return null;
  return (
    <ResponsiveContainer width="100%" height={80}>
      <LineChart data={data}>
        <XAxis dataKey="date" hide />
        <YAxis domain={[0, 100]} hide />
        <Tooltip formatter={(value: number) => [value, 'Score']} />
        <Line
          type="monotone"
          dataKey="score"
          stroke="hsl(var(--primary))"
          strokeWidth={2}
          dot={false}
          fill="hsl(var(--primary) / 0.1)"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
