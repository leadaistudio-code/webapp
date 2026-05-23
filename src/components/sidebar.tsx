"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Settings, Inbox, BarChart3, UserCog, CircleUser, FileText, Activity, Plug, CreditCard, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/constants";

export type SidebarAgent = {
  key: string;
  name: string;
  title: string;
  emoji: string;
  color: string;
  pendingCount: number;
};

export function Sidebar({ agents, pendingTotal, canManage }: { agents: SidebarAgent[]; pendingTotal: number; canManage: boolean }) {
  const pathname = usePathname();
  const ceo = agents.find((a) => a.key === "ceo");
  const team = agents.filter((a) => a.key !== "ceo");

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-border/70 bg-card/50 backdrop-blur-xl">
      <Link href="/dashboard" className="flex items-center gap-2 px-5 py-4 text-lg font-bold">
        <span className="grid h-8 w-8 place-items-center rounded-xl text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2))]">A</span>
        {APP_NAME}
      </Link>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        <NavItem href="/dashboard" active={isActive("/dashboard")} icon={<LayoutDashboard className="h-4 w-4" />}>
          CEO Command Centre
          {pendingTotal > 0 && (
            <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
              {pendingTotal}
            </span>
          )}
        </NavItem>
        <NavItem href="/performance" active={isActive("/performance")} icon={<BarChart3 className="h-4 w-4" />}>
          Performance
        </NavItem>
        <NavItem href="/deliverables" active={isActive("/deliverables")} icon={<FileText className="h-4 w-4" />}>
          Deliverables
        </NavItem>
        <NavItem href="/activity" active={isActive("/activity")} icon={<Activity className="h-4 w-4" />}>
          Activity
        </NavItem>
        <NavItem href="/agents" active={pathname === "/agents"} icon={<Users className="h-4 w-4" />}>
          Team &amp; org chart
        </NavItem>

        <p className="px-3 pt-5 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Workspace
        </p>
        {canManage && (
          <NavItem href="/team" active={isActive("/team")} icon={<UserCog className="h-4 w-4" />}>
            Team
          </NavItem>
        )}
        {canManage && (
          <NavItem href="/integrations" active={isActive("/integrations")} icon={<Plug className="h-4 w-4" />}>
            Integrations
          </NavItem>
        )}
        {canManage && (
          <NavItem href="/billing" active={isActive("/billing")} icon={<CreditCard className="h-4 w-4" />}>
            Billing &amp; plan
          </NavItem>
        )}
        <NavItem href="/settings" active={isActive("/settings")} icon={<Settings className="h-4 w-4" />}>
          Company settings
        </NavItem>
        <NavItem href="/help" active={isActive("/help")} icon={<HelpCircle className="h-4 w-4" />}>
          Help &amp; docs
        </NavItem>
        <NavItem href="/profile" active={isActive("/profile")} icon={<CircleUser className="h-4 w-4" />}>
          Profile
        </NavItem>

        <p className="px-3 pt-5 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Agents
        </p>
        {ceo && <AgentNavItem agent={ceo} active={isActive(`/agents/${ceo.key}`)} />}
        {team.map((a) => (
          <AgentNavItem key={a.key} agent={a} active={isActive(`/agents/${a.key}`)} />
        ))}
      </nav>

      <div className="border-t border-border p-3 text-xs text-muted-foreground">
        <Inbox className="mr-1 inline h-3.5 w-3.5" />
        {pendingTotal} proposal{pendingTotal === 1 ? "" : "s"} awaiting your review
      </div>
    </aside>
  );
}

function NavItem({
  href,
  active,
  icon,
  children,
}: {
  href: string;
  active: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {icon}
      {children}
    </Link>
  );
}

function AgentNavItem({ agent, active }: { agent: SidebarAgent; active: boolean }) {
  return (
    <Link
      href={`/agents/${agent.key}`}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-sm" style={{ backgroundColor: `${agent.color}1a` }}>
        {agent.emoji}
      </span>
      <span className="truncate">{agent.name}</span>
      {agent.pendingCount > 0 && (
        <span className="ml-auto rounded-full bg-muted px-1.5 text-xs text-muted-foreground">{agent.pendingCount}</span>
      )}
    </Link>
  );
}
