import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ActivityFeed, type ActivityItem } from "@/components/activity-feed";

export const metadata = { title: "Activity" };
export const dynamic = "force-dynamic";

export default async function ActivityPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const rows = await prisma.activity.findMany({
    where: { companyId: session.companyId },
    include: { agent: { select: { emoji: true, color: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  const items: ActivityItem[] = rows.map((a) => ({
    id: a.id,
    type: a.type,
    message: a.message,
    createdAt: a.createdAt.toISOString(),
    agent: a.agent ? { emoji: a.agent.emoji, color: a.agent.color, name: a.agent.name } : null,
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Activity</h1>
        <p className="text-sm text-muted-foreground">Everything your AI team has been doing, newest first.</p>
      </div>
      <ActivityFeed items={items} />
    </div>
  );
}
