"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Zap, Network } from "lucide-react";
import { Button } from "@/components/ui/button";

type Scope = "standup" | "orchestrate" | { agentKey: string };

/** Triggers a standup, a team orchestration, or a single agent run, then refreshes. */
export function RunButton({
  scope,
  label = "Run daily standup",
  variant = "primary",
}: {
  scope: Scope;
  label?: string;
  variant?: "primary" | "outline";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setMsg(null);
    const url =
      scope === "standup" ? "/api/standup" : scope === "orchestrate" ? "/api/orchestrate" : `/api/agents/${scope.agentKey}/run`;
    try {
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        const demo = data.source === "mock" ? " (demo)" : "";
        setMsg(
          scope === "orchestrate"
            ? `CEO delegated ${data.count} task${data.count === 1 ? "" : "s"}${demo}.`
            : `${data.count} new proposal${data.count === 1 ? "" : "s"} filed${demo}.`,
        );
        router.refresh();
      } else {
        setMsg(data.error ?? "Failed.");
      }
    } catch {
      setMsg("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Button onClick={run} disabled={loading} variant={variant}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : scope === "orchestrate" ? <Network className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
        {label}
      </Button>
      {msg && <span className="text-sm text-muted-foreground">{msg}</span>}
    </div>
  );
}
