import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AGENT_CATALOG } from "@/lib/agents/catalog";

export const metadata = { title: "Team & org chart" };
export const dynamic = "force-dynamic";

export default async function AgentsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const agents = await prisma.agent.findMany({
    where: { companyId: session.companyId },
    include: {
      _count: {
        select: {
          proposals: { where: { status: "PENDING" } },
          tasks: { where: { status: { in: ["TODO", "IN_PROGRESS"] } } },
        },
      },
    },
  });

  const order = new Map(AGENT_CATALOG.map((a, i) => [a.key, i]));
  agents.sort((a, b) => (order.get(a.key) ?? 99) - (order.get(b.key) ?? 99));
  const ceo = agents.find((a) => a.key === "ceo");
  const team = agents.filter((a) => a.key !== "ceo");

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Team &amp; org chart</h1>
        <p className="text-sm text-muted-foreground">Every agent reports to the CEO. Click any agent to open their dashboard.</p>
      </div>

      {ceo && (
        <div className="flex justify-center">
          <AgentCard agent={ceo} wide />
        </div>
      )}

      <div className="relative">
        <div className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          reports to CEO
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((a) => (
            <AgentCard key={a.id} agent={a} />
          ))}
        </div>
      </div>
    </div>
  );
}

type AgentWithCounts = {
  key: string;
  name: string;
  title: string;
  department: string;
  description: string;
  emoji: string;
  color: string;
  _count: { proposals: number; tasks: number };
};

function AgentCard({ agent, wide }: { agent: AgentWithCounts; wide?: boolean }) {
  return (
    <Link href={`/agents/${agent.key}`} className={wide ? "block w-full max-w-md" : "block"}>
      <Card className="group h-full p-5 transition-shadow hover:shadow-md">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-2xl" style={{ backgroundColor: `${agent.color}1a` }}>
            {agent.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{agent.name}</p>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <p className="text-sm text-muted-foreground">{agent.title}</p>
          </div>
        </div>
        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{agent.description}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="muted">{agent.department}</Badge>
          {agent._count.proposals > 0 && <Badge tone="warning">{agent._count.proposals} pending</Badge>}
          {agent._count.tasks > 0 && <Badge tone="primary">{agent._count.tasks} active tasks</Badge>}
        </div>
      </Card>
    </Link>
  );
}
