import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IntegrationsCard } from "@/components/integrations-card";
import { googleConfigured, getGoogleIntegration } from "@/lib/integrations/google";

export const metadata = { title: "Integrations" };
export const dynamic = "force-dynamic";

const BANNERS: Record<string, { tone: "ok" | "err"; text: string }> = {
  connected: { tone: "ok", text: "Gmail connected — agents can now draft emails." },
  denied: { tone: "err", text: "Gmail connection was cancelled." },
  error: { tone: "err", text: "Couldn't connect Gmail. Please try again." },
  unconfigured: { tone: "err", text: "Add Google OAuth credentials to .env first." },
};

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!isManager(session.role)) redirect("/dashboard");

  const { google } = await searchParams;
  const banner = google ? BANNERS[google] : undefined;
  const gIntegration = await getGoogleIntegration(session.companyId);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Integrations</h1>
        <p className="text-sm text-muted-foreground">Connect external accounts so your agents can act, not just draft internally.</p>
      </div>

      {banner && (
        <div className={`rounded-md border px-4 py-3 text-sm ${banner.tone === "ok" ? "border-success/40 bg-success/10 text-success" : "border-danger/40 bg-danger/10 text-danger"}`}>
          {banner.text}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Connected accounts</CardTitle>
          <CardDescription>More integrations (Slack, Google Drive, GitHub) are on the way.</CardDescription>
        </CardHeader>
        <CardContent>
          <IntegrationsCard configured={googleConfigured()} connected={!!gIntegration} email={gIntegration?.accountEmail ?? null} />
        </CardContent>
      </Card>
    </div>
  );
}
