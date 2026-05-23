import { Inbox, CheckCircle2, ListTodo, FileText } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { isoDay, formatRelative } from "@/lib/utils";
import { StatCard } from "@/components/stat-card";
import { RunButton } from "@/components/standup-button";
import { ProposalReviewCard, type ReviewProposal } from "@/components/proposal-review-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Carousel } from "@/components/ui/carousel";
import { DeliverableDialog, DeliverableCard, type DeliverableData } from "@/components/deliverable-dialog";
import { Reveal } from "@/components/ui/motion";

export const metadata = { title: "CEO Command Centre" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const companyId = session.companyId;
  const canManage = isManager(session.role);
  const today = isoDay();
  const startOfDay = new Date(`${today}T00:00:00`);

  const [pending, approvedToday, tasksInProgress, deliverableCount, activity, deliverables] = await Promise.all([
    prisma.proposal.findMany({
      where: { companyId, status: "PENDING" },
      include: { agent: true },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    }),
    prisma.proposal.count({ where: { companyId, status: "APPROVED", decidedAt: { gte: startOfDay } } }),
    prisma.task.count({ where: { companyId, status: "IN_PROGRESS" } }),
    prisma.deliverable.count({ where: { companyId } }),
    prisma.activity.findMany({
      where: { companyId },
      include: { agent: true },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.deliverable.findMany({ where: { companyId }, include: { agent: true }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);

  const reviewItems: ReviewProposal[] = pending.map((p) => ({
    id: p.id,
    title: p.title,
    summary: p.summary,
    rationale: p.rationale,
    category: p.category,
    priority: p.priority,
    agentName: p.agent.name,
    agentTitle: p.agent.title,
    agentEmoji: p.agent.emoji,
    agentColor: p.agent.color,
  }));

  const deliverableCards: DeliverableData[] = deliverables.map((d) => ({
    id: d.id, title: d.title, kind: d.kind, content: d.content,
    agentName: d.agent.name, agentEmoji: d.agent.emoji, createdAt: d.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">CEO Command Centre</h1>
          <p className="text-sm text-muted-foreground">
            Review what your team proposes and approve the work that moves the business forward.
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <RunButton scope="orchestrate" label="Orchestrate team" variant="outline" />
            <RunButton scope="standup" />
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Awaiting review" value={pending.length} icon={<Inbox className="h-4 w-4" />} accent="#d97706" hint="Proposals needing your decision" />
        <StatCard label="Approved today" value={approvedToday} icon={<CheckCircle2 className="h-4 w-4" />} accent="#16a34a" />
        <StatCard label="Tasks in progress" value={tasksInProgress} icon={<ListTodo className="h-4 w-4" />} accent="#7c5cff" />
        <StatCard label="Work delivered" value={deliverableCount} icon={<FileText className="h-4 w-4" />} accent="#22d3ee" hint="Finished deliverables from your team" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Proposals awaiting your approval</h2>
            <span className="text-sm text-muted-foreground">{pending.length} pending</span>
          </div>
          {reviewItems.length === 0 ? (
            <Card className="p-10 text-center">
              <p className="text-sm text-muted-foreground">
                Inbox zero. Run the daily standup to have your agents surface fresh proposals.
              </p>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {reviewItems.map((p) => (
                <ProposalReviewCard key={p.id} proposal={p} canApprove={canManage} />
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold">Activity</h2>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Latest from your team</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activity.length === 0 && <p className="text-sm text-muted-foreground">No activity yet.</p>}
              {activity.map((a) => (
                <div key={a.id} className="flex gap-3 text-sm">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs" style={{ backgroundColor: a.agent ? `${a.agent.color}1a` : "var(--muted)" }}>
                    {a.agent?.emoji ?? "•"}
                  </span>
                  <div className="min-w-0">
                    <p className="line-clamp-3 text-foreground/90">{a.message}</p>
                    <p className="text-xs text-muted-foreground">{formatRelative(a.createdAt)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {deliverableCards.length > 0 && (
        <Reveal>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Latest work delivered</h2>
            <span className="text-sm text-muted-foreground">{deliverableCount} total</span>
          </div>
          <Carousel showArrows={deliverableCards.length > 3}>
            {deliverableCards.map((d) => (
              <div key={d.id} className="min-w-0 flex-[0_0_85%] sm:flex-[0_0_45%] lg:flex-[0_0_31%]">
                <DeliverableDialog deliverable={d} trigger={<DeliverableCard deliverable={d} />} />
              </div>
            ))}
          </Carousel>
        </Reveal>
      )}
    </div>
  );
}
