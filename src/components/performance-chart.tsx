"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

export type SeriesPoint = { date: string; proposals: number; completed: number; deliverables: number };

export function PerformanceChart({ data }: { data: SeriesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gProposals" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b6dff" stopOpacity={0.6} />
            <stop offset="100%" stopColor="#8b6dff" stopOpacity={0.05} />
          </linearGradient>
          <linearGradient id="gCompleted" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.6} />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.05} />
          </linearGradient>
          <linearGradient id="gDeliverables" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d946ef" stopOpacity={0.6} />
            <stop offset="100%" stopColor="#d946ef" stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} minTickGap={16} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
        <Tooltip
          contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }}
          labelStyle={{ color: "var(--foreground)" }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey="proposals" name="Proposals" stroke="#8b6dff" fill="url(#gProposals)" strokeWidth={2} />
        <Area type="monotone" dataKey="completed" name="Tasks done" stroke="#22d3ee" fill="url(#gCompleted)" strokeWidth={2} />
        <Area type="monotone" dataKey="deliverables" name="Deliverables" stroke="#d946ef" fill="url(#gDeliverables)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
