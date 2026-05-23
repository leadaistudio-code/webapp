import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isoDay, formatRelative } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RunButton } from "@/components/standup-button";
import { TaskList, type TaskItem } from "@/components/task-list";
import { KpiChart, type KpiPoint } from "@/components/kpi-chart";
import { ProposalStatusBadge, PriorityBadge } from "@/components/domain-badges";
import { AgentChat } from "@/components/agent-chat";
import { Carousel } from "@/components/ui/carousel";
import { DeliverableDialog, DeliverableCard, type DeliverableData } from "@/components/deliverable-dialog";
import { getAgentDef } from "@/lib/agents/catalog";
import { isManager } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const def = getAgentDef(key);
  return { title: def ? `${def.name} · ${def.title}` : "Agent" };
}

export default async function AgentPage({ params }: { params: Promise<{ key: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { key } = await params;

  const agent = await prisma.agent.findUnique({
    where: { companyId_key: { companyId: session.companyId, key } },
  });
  if (!agent) notFound();

  const today = isoDay();
  const [kpis, tasks, proposals, chat, deliverables] = await Promise.all([
    prisma.kpi.findMany({ where: { agentId: agent.id, period: today }, orderBy: { createdAt: "asc" } }),
    prisma.task.findMany({
      where: { agentId: agent.id },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 25,
      include: {
        deliverables: { orderBy: { createdAt: "desc" }, take: 1 },
        delegatedBy: { select: { name: true, emoji: true } },
      },
    }),
    prisma.proposal.findMany({ where: { agentId: agent.id }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.chatMessage.findMany({ where: { agentId: agent.id }, orderBy: { createdAt: "asc" }, take: 50, select: { role: true, content: true } }),
    prisma.deliverable.findMany({ where: { agentId: agent.id }, orderBy: { createdAt: "desc" }, take: 12 }),
  ]);

  const toDeliverable = (d: { id: string; title: string; kind: string; content: string; createdAt: Date }): DeliverableData => ({
    id: d.id, title: d.title, kind: d.kind, content: d.content,
    agentName: agent.name, agentEmoji: agent.emoji, createdAt: d.createdAt.toISOString(),
  });

  const chartData: KpiPoint[] = kpis.map((k) => ({
    name: k.name.length > 14 ? k.name.slice(0, 13) + "…" : k.name,
    value: k.value,
    target: k.target ?? 0,
  }));

  const taskItems: TaskItem[] = tasks.map((t) => ({
    id: t.id, title: t.title, description: t.description, status: t.status, priority: t.priority,
    deliverable: t.deliverables[0] ? toDeliverable(t.deliverables[0]) : null,
    delegatedBy: t.delegatedBy ? { name: t.delegatedBy.name, emoji: t.delegatedBy.emoji } : null,
  }));

  const deliverableCards = deliverables.map(toDeliverable);
  const doneCount = tasks.filter((t) => t.status === "DONE").length;
  const isCeo = agent.key === "ceo";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl text-3xl" style={{ backgroundColor: `${agent.color}1a` }}>
            {agent.emoji}
          </span>
          <div>
            <h1 className="text-2xl font-bold">{agent.name}</h1>
            <p className="text-sm text-muted-foreground">{agent.title} · {agent.department}</p>
            <p className="mt-2 max-w-2xl text-sm text-foreground/80">{agent.description}</p>
          </div>
        </div>
        {isManager(session.role) && (
          <RunButton scope={{ agentKey: agent.key }} label={isCeo ? "Review the team" : `Have ${agent.name} research`} />
        )}
      </div>

      {/* KPIs */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">KPIs · today</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => {
            const target = k.target ?? 0;
            const pct = target > 0 ? Math.min(100, Math.round((k.value / target) * 100)) : 0;
            return (
              <Card key={k.id} className="p-4">
                <p className="text-sm text-muted-foreground">{k.name}</p>
                <p className="mt-1 text-2xl font-bold">
                  {k.value.toLocaleString()}<span className="ml-1 text-base font-normal text-muted-foreground">{k.unit}</span>
                </p>
                {target > 0 && (
                  <>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: agent.color }} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">Target: {target.toLocaleString()}{k.unit}</p>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Work delivered */}
      {deliverableCards.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Work delivered</h2>
          <Carousel showArrows={deliverableCards.length > 2}>
            {deliverableCards.map((d) => (
              <div key={d.id} className="min-w-0 flex-[0_0_85%] sm:flex-[0_0_48%] lg:flex-[0_0_32%]">
                <DeliverableDialog deliverable={d} trigger={<DeliverableCard deliverable={d} />} />
              </div>
            ))}
          </Carousel>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Chart + tasks */}
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardHeader><CardTitle className="text-sm">Current vs target</CardTitle></CardHeader>
            <CardContent>
              {chartData.length > 0 ? <KpiChart data={chartData} color={agent.color} /> : <p className="text-sm text-muted-foreground">No KPIs yet.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-sm">Tasks</CardTitle>
              <span className="text-xs text-muted-foreground">{doneCount} done · {tasks.length} total</span>
            </CardHeader>
            <CardContent><TaskList tasks={taskItems} /></CardContent>
          </Card>
        </div>

        {/* Chat + proposals */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="text-sm">Chat with {agent.name}</CardTitle></CardHeader>
            <CardContent>
              <AgentChat
                agentKey={agent.key}
                agentName={agent.name}
                agentEmoji={agent.emoji}
                agentColor={agent.color}
                initial={chat.map((c) => ({ role: c.role as "user" | "assistant", content: c.content }))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">{isCeo ? "Recent decisions" : "Proposals to the CEO"}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {proposals.length === 0 && <p className="text-sm text-muted-foreground">No proposals yet.</p>}
              {proposals.map((p) => (
                <div key={p.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <PriorityBadge value={p.priority} />
                    <ProposalStatusBadge value={p.status} />
                  </div>
                  <p className="mt-2 text-sm font-medium">{p.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{p.summary}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{formatRelative(p.createdAt)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
