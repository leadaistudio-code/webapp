import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CompanySettingsForm } from "@/components/company-settings-form";
import { AgentRenameForm } from "@/components/agent-rename-form";
import { AGENT_CATALOG } from "@/lib/agents/catalog";

export const metadata = { title: "Company settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const [company, agents] = await Promise.all([
    prisma.company.findUniqueOrThrow({ where: { id: session.companyId } }),
    prisma.agent.findMany({
      where: { companyId: session.companyId },
      select: { key: true, name: true, title: true, emoji: true, color: true },
    }),
  ]);
  const order = new Map(AGENT_CATALOG.map((a, i) => [a.key, i]));
  agents.sort((a, b) => (order.get(a.key) ?? 99) - (order.get(b.key) ?? 99));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Company settings</h1>
        <p className="text-sm text-muted-foreground">This is the context your AI team works from.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Business profile</CardTitle>
          <CardDescription>Keep this current so your agents propose relevant work.</CardDescription>
        </CardHeader>
        <CardContent>
          <CompanySettingsForm company={company} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Rename your agents</CardTitle>
          <CardDescription>Give each agent a name and title that fits your company. Renames apply everywhere, including how they introduce themselves.</CardDescription>
        </CardHeader>
        <CardContent>
          <AgentRenameForm agents={agents} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI provider</CardTitle>
          <CardDescription>How proposals are generated.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {process.env.OPENAI_API_KEY?.trim() ? (
            <p>✅ Connected to OpenAI (<span className="font-mono">{process.env.OPENAI_MODEL || "gpt-4o-mini"}</span>). Agents generate live proposals.</p>
          ) : (
            <p>
              Running in <span className="font-medium text-foreground">demo mode</span>. Add <span className="font-mono">OPENAI_API_KEY</span> to your <span className="font-mono">.env</span> to switch on live AI proposals.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
