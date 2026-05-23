import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isManager } from "@/lib/constants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TeamManager } from "@/components/team-manager";

export const metadata = { title: "Team" };
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!isManager(session.role)) redirect("/dashboard");

  const [members, invites] = await Promise.all([
    prisma.user.findMany({
      where: { companyId: session.companyId },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invitation.findMany({
      where: { companyId: session.companyId, status: "PENDING", expiresAt: { gt: new Date() } },
      select: { id: true, email: true, role: true, token: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Team</h1>
        <p className="text-sm text-muted-foreground">Invite colleagues and manage who can run and approve your AI team.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Members &amp; invites</CardTitle>
          <CardDescription>Owners and admins can run agents, approve work, and manage the team. Members have read-only access.</CardDescription>
        </CardHeader>
        <CardContent>
          <TeamManager members={members} invites={invites} currentUserId={session.userId} />
        </CardContent>
      </Card>
    </div>
  );
}
