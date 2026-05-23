import { prisma } from "./prisma";
import { AGENT_CATALOG } from "./agents/catalog";

export type Range = "day" | "week" | "month";

export const RANGE_META: Record<Range, { label: string; days: number }> = {
  day: { label: "Today", days: 1 },
  week: { label: "Last 7 days", days: 7 },
  month: { label: "Last 30 days", days: 30 },
};

export function parseRange(value?: string): Range {
  return value === "day" || value === "month" ? value : value === "week" ? "week" : "week";
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export type AgentPerformance = {
  key: string;
  name: string;
  title: string;
  emoji: string;
  color: string;
  proposals: number;
  approved: number;
  rejected: number;
  approvalRate: number; // 0-100
  tasksCompleted: number;
  openTasks: number;
  deliverables: number;
  output: number; // tasksCompleted + deliverables
  activeDays: number;
  utilization: number; // 0-100 = activeDays / period days
  lastActivity: string | null;
};

export type PerformanceData = {
  range: Range;
  days: number;
  from: Date;
  totals: {
    proposals: number;
    approved: number;
    decided: number;
    approvalRate: number;
    tasksCompleted: number;
    deliverables: number;
    openTasks: number;
    avgUtilization: number;
    activeAgents: number;
  };
  series: { date: string; proposals: number; completed: number; deliverables: number }[];
  agents: AgentPerformance[];
};

/** Aggregate company performance over the selected range. */
export async function getPerformance(companyId: string, range: Range): Promise<PerformanceData> {
  const days = RANGE_META[range].days;
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - (days - 1));

  const [agents, proposals, tasks, deliverables, activities] = await Promise.all([
    prisma.agent.findMany({
      where: { companyId },
      select: { id: true, key: true, name: true, title: true, emoji: true, color: true },
    }),
    prisma.proposal.findMany({
      where: { companyId },
      select: { agentId: true, status: true, createdAt: true, decidedAt: true },
    }),
    prisma.task.findMany({
      where: { companyId },
      select: { agentId: true, status: true, createdAt: true, completedAt: true },
    }),
    prisma.deliverable.findMany({
      where: { companyId },
      select: { agentId: true, createdAt: true },
    }),
    prisma.activity.findMany({
      where: { companyId, createdAt: { gte: from } },
      select: { agentId: true, createdAt: true },
    }),
  ]);

  const inRange = (d: Date | null | undefined) => !!d && d >= from;

  // Time series buckets (one per day in range).
  const series: PerformanceData["series"] = [];
  const idx = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    const key = dayKey(d);
    idx.set(key, series.length);
    series.push({ date: key.slice(5), proposals: 0, completed: 0, deliverables: 0 });
  }
  const bump = (d: Date, field: "proposals" | "completed" | "deliverables") => {
    const i = idx.get(dayKey(d));
    if (i !== undefined) series[i][field] += 1;
  };
  proposals.forEach((p) => inRange(p.createdAt) && bump(p.createdAt, "proposals"));
  tasks.forEach((t) => inRange(t.completedAt) && bump(t.completedAt!, "completed"));
  deliverables.forEach((d) => inRange(d.createdAt) && bump(d.createdAt, "deliverables"));

  // Per-agent active days from activity.
  const activeDaysByAgent = new Map<string, Set<string>>();
  const lastActivityByAgent = new Map<string, Date>();
  activities.forEach((a) => {
    if (!a.agentId) return;
    if (!activeDaysByAgent.has(a.agentId)) activeDaysByAgent.set(a.agentId, new Set());
    activeDaysByAgent.get(a.agentId)!.add(dayKey(a.createdAt));
    const prev = lastActivityByAgent.get(a.agentId);
    if (!prev || a.createdAt > prev) lastActivityByAgent.set(a.agentId, a.createdAt);
  });

  const order = new Map(AGENT_CATALOG.map((a, i) => [a.key, i]));

  const perAgent: AgentPerformance[] = agents.map((agent) => {
    const aProps = proposals.filter((p) => p.agentId === agent.id);
    const proposalsInRange = aProps.filter((p) => inRange(p.createdAt)).length;
    const decided = aProps.filter((p) => inRange(p.decidedAt) && p.status !== "PENDING");
    const approved = decided.filter((p) => p.status === "APPROVED").length;
    const rejected = decided.filter((p) => p.status === "REJECTED").length;
    const aTasks = tasks.filter((t) => t.agentId === agent.id);
    const tasksCompleted = aTasks.filter((t) => inRange(t.completedAt)).length;
    const openTasks = aTasks.filter((t) => t.status === "TODO" || t.status === "IN_PROGRESS").length;
    const deliverableCount = deliverables.filter((d) => d.agentId === agent.id && inRange(d.createdAt)).length;
    const activeDays = activeDaysByAgent.get(agent.id)?.size ?? 0;
    const last = lastActivityByAgent.get(agent.id) ?? null;

    return {
      key: agent.key,
      name: agent.name,
      title: agent.title,
      emoji: agent.emoji,
      color: agent.color,
      proposals: proposalsInRange,
      approved,
      rejected,
      approvalRate: approved + rejected > 0 ? Math.round((approved / (approved + rejected)) * 100) : 0,
      tasksCompleted,
      openTasks,
      deliverables: deliverableCount,
      output: tasksCompleted + deliverableCount,
      activeDays,
      utilization: Math.min(100, Math.round((activeDays / days) * 100)),
      lastActivity: last ? last.toISOString() : null,
    };
  });

  perAgent.sort((a, b) => b.output - a.output || (order.get(a.key) ?? 99) - (order.get(b.key) ?? 99));

  const decidedTotal = perAgent.reduce((n, a) => n + a.approved + a.rejected, 0);
  const approvedTotal = perAgent.reduce((n, a) => n + a.approved, 0);
  const utilSum = perAgent.reduce((n, a) => n + a.utilization, 0);

  return {
    range,
    days,
    from,
    totals: {
      proposals: perAgent.reduce((n, a) => n + a.proposals, 0),
      approved: approvedTotal,
      decided: decidedTotal,
      approvalRate: decidedTotal > 0 ? Math.round((approvedTotal / decidedTotal) * 100) : 0,
      tasksCompleted: perAgent.reduce((n, a) => n + a.tasksCompleted, 0),
      deliverables: perAgent.reduce((n, a) => n + a.deliverables, 0),
      openTasks: perAgent.reduce((n, a) => n + a.openTasks, 0),
      avgUtilization: perAgent.length ? Math.round(utilSum / perAgent.length) : 0,
      activeAgents: perAgent.filter((a) => a.activeDays > 0).length,
    },
    series,
    agents: perAgent,
  };
}
