import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, CheckCircle2, ListTodo, Zap, Gauge, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPerformance, parseRange, RANGE_META, type Range } from "@/lib/analytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import { PerformanceChart } from "@/components/performance-chart";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { cn, formatRelative } from "@/lib/utils";

export const metadata = { title: "Agent performance" };
export const dynamic = "force-dynamic";

const RANGES: Range[] = ["day", "week", "month"];

export default async function PerformancePage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { range: rangeParam } = await searchParams;
  const range = parseRange(rangeParam);
  const data = await getPerformance(session.companyId, range);
  const { totals } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header + range toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Agent performance</h1>
          <p className="text-sm text-muted-foreground">
            How your team is performing · {RANGE_META[range].label.toLowerCase()}
          </p>
        </div>
        <div className="inline-flex rounded-full border border-border bg-card/60 p-1 backdrop-blur-sm">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`/performance?range=${r}`}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium capitalize transition-colors",
                r === range ? "text-primary-foreground [background-image:linear-gradient(110deg,var(--grad-1),var(--grad-2))]" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r === "day" ? "Daily" : r === "week" ? "Weekly" : "Monthly"}
            </Link>
          ))}
        </div>
      </div>

      {/* Stat row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Proposals filed" value={<AnimatedCounter value={totals.proposals} />} icon={<FileText className="h-4 w-4" />} accent="#8b6dff" />
        <StatCard label="Approval rate" value={<AnimatedCounter value={totals.approvalRate} suffix="%" />} icon={<CheckCircle2 className="h-4 w-4" />} accent="#16a34a" hint={`${totals.approved}/${totals.decided} decided`} />
        <StatCard label="Tasks completed" value={<AnimatedCounter value={totals.tasksCompleted} />} icon={<ListTodo className="h-4 w-4" />} accent="#22d3ee" />
        <StatCard label="Deliverables" value={<AnimatedCounter value={totals.deliverables} />} icon={<Zap className="h-4 w-4" />} accent="#d946ef" />
        <StatCard label="Avg utilization" value={<AnimatedCounter value={totals.avgUtilization} suffix="%" />} icon={<Gauge className="h-4 w-4" />} accent="#f59e0b" hint="Share of days active" />
        <StatCard label="Active agents" value={<AnimatedCounter value={totals.activeAgents} />} icon={<Users className="h-4 w-4" />} accent="#7c5cff" hint={`of ${data.agents.length}`} />
      </div>

      {/* Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Output over time</CardTitle>
        </CardHeader>
        <CardContent>
          <PerformanceChart data={data.series} />
        </CardContent>
      </Card>

      {/* Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Per-agent performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="py-2 pr-3 font-medium">Agent</th>
                  <th className="py-2 pr-3 text-right font-medium">Proposals</th>
                  <th className="py-2 pr-3 text-right font-medium">Approval</th>
                  <th className="py-2 pr-3 text-right font-medium">Done</th>
                  <th className="py-2 pr-3 text-right font-medium">Open</th>
                  <th className="py-2 pr-3 text-right font-medium">Deliverables</th>
                  <th className="py-2 pr-3 font-medium">Utilization</th>
                  <th className="py-2 pr-3 text-right font-medium">Last active</th>
                </tr>
              </thead>
              <tbody>
                {data.agents.map((a, i) => (
                  <tr key={a.key} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                    <td className="py-3 pr-3 text-muted-foreground">{i + 1}</td>
                    <td className="py-3 pr-3">
                      <Link href={`/agents/${a.key}`} className="flex items-center gap-2 hover:underline">
                        <span className="grid h-7 w-7 place-items-center rounded-full text-sm" style={{ backgroundColor: `${a.color}22` }}>{a.emoji}</span>
                        <span>
                          <span className="block font-medium">{a.name}</span>
                          <span className="block text-xs text-muted-foreground">{a.title}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums">{a.proposals}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{a.approved + a.rejected > 0 ? `${a.approvalRate}%` : "—"}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{a.tasksCompleted}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{a.openTasks}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{a.deliverables}</td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full" style={{ width: `${a.utilization}%`, backgroundColor: a.color }} />
                        </div>
                        <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{a.utilization}%</span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-right text-xs text-muted-foreground">{a.lastActivity ? formatRelative(a.lastActivity) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        Utilization = share of {RANGE_META[range].label.toLowerCase()} the agent was active. Output ranks by tasks completed + deliverables produced.
      </p>
    </div>
  );
}
