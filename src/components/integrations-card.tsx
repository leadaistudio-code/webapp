"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Loader2, CheckCircle2, PlugZap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function IntegrationsCard({
  configured,
  connected,
  email,
}: {
  configured: boolean;
  connected: boolean;
  email: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function disconnect() {
    setBusy(true);
    await fetch("/api/integrations/google/disconnect", { method: "POST" });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
          <Mail className="h-5 w-5" />
        </span>
        <div>
          <div className="flex items-center gap-2">
            <p className="font-medium">Gmail</p>
            {connected ? (
              <Badge tone="success"><CheckCircle2 className="h-3 w-3" /> Connected</Badge>
            ) : (
              <Badge tone="muted">Not connected</Badge>
            )}
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {connected
              ? `Agents can draft emails in ${email ?? "your account"}. Drafts only — nothing is sent automatically.`
              : "Let agents turn deliverables into Gmail drafts for you to review and send."}
          </p>
        </div>
      </div>

      <div className="shrink-0">
        {!configured ? (
          <p className="max-w-xs text-xs text-muted-foreground">
            Add <span className="font-mono">GOOGLE_CLIENT_ID</span> and{" "}
            <span className="font-mono">GOOGLE_CLIENT_SECRET</span> to <span className="font-mono">.env</span> to enable.
          </p>
        ) : connected ? (
          <Button variant="outline" size="sm" onClick={disconnect} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Disconnect
          </Button>
        ) : (
          <a href="/api/integrations/google/connect">
            <Button size="sm"><PlugZap className="h-4 w-4" /> Connect Gmail</Button>
          </a>
        )}
      </div>
    </div>
  );
}
