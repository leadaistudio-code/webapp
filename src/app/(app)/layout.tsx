import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Sidebar, type SidebarAgent } from "@/components/sidebar";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Aurora } from "@/components/ui/aurora";
import { isManager } from "@/lib/constants";
import { initials } from "@/lib/utils";
import { AGENT_CATALOG } from "@/lib/agents/catalog";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const agents = await prisma.agent.findMany({
    where: { companyId: session.companyId },
    select: {
      key: true,
      name: true,
      title: true,
      emoji: true,
      color: true,
      _count: { select: { proposals: { where: { status: "PENDING" } } } },
    },
  });

  // Preserve catalog ordering (CEO first, etc.).
  const order = new Map(AGENT_CATALOG.map((a, i) => [a.key, i]));
  const sidebarAgents: SidebarAgent[] = agents
    .map((a) => ({
      key: a.key,
      name: a.name,
      title: a.title,
      emoji: a.emoji,
      color: a.color,
      pendingCount: a._count.proposals,
    }))
    .sort((a, b) => (order.get(a.key) ?? 99) - (order.get(b.key) ?? 99));

  const pendingTotal = sidebarAgents.reduce((n, a) => n + a.pendingCount, 0);

  return (
    <div className="flex">
      <Aurora />
      <Sidebar agents={sidebarAgents} pendingTotal={pendingTotal} canManage={isManager(session.role)} />
      <div className="flex h-screen flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-border/60 bg-card/40 px-6 py-3 backdrop-blur-xl">
          <div>
            <p className="text-sm font-semibold">{user.company.name}</p>
            <p className="text-xs text-muted-foreground">
              {user.company.industry || "Set your company details in Settings"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/profile" className="flex items-center gap-3 rounded-full pl-2 transition-colors hover:bg-muted" title="Your profile">
              <div className="text-right">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{user.role}</p>
              </div>
              <div className="grid h-9 w-9 place-items-center rounded-full text-sm font-semibold text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2))]">
                {initials(user.name)}
              </div>
            </Link>
            <ThemeToggle />
            <LogoutButton />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
