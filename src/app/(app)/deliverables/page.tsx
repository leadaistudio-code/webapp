import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DeliverablesLibrary } from "@/components/deliverables-library";
import type { DeliverableData } from "@/components/deliverable-dialog";

export const metadata = { title: "Deliverables" };
export const dynamic = "force-dynamic";

export default async function DeliverablesPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const rows = await prisma.deliverable.findMany({
    where: { companyId: session.companyId },
    include: { agent: { select: { name: true, emoji: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const deliverables: DeliverableData[] = rows.map((d) => ({
    id: d.id,
    title: d.title,
    kind: d.kind,
    content: d.content,
    agentName: d.agent.name,
    agentEmoji: d.agent.emoji,
    createdAt: d.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Deliverables library</h1>
        <p className="text-sm text-muted-foreground">
          Every work product your agents have produced — {deliverables.length} total. Click any to read, copy or download.
        </p>
      </div>
      <DeliverablesLibrary deliverables={deliverables} />
    </div>
  );
}
