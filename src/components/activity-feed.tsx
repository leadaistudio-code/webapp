"use client";

import { useState } from "react";
import { cn, formatRelative } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export type ActivityItem = {
  id: string;
  type: string;
  message: string;
  createdAt: string;
  agent: { emoji: string; color: string; name: string } | null;
};

const FILTERS = ["ALL", "REPORT", "PROPOSAL", "TASK", "INFO"] as const;
const TYPE_TONE: Record<string, "primary" | "success" | "warning" | "muted"> = {
  REPORT: "warning",
  PROPOSAL: "primary",
  TASK: "success",
  INFO: "muted",
};

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const shown = filter === "ALL" ? items : items.filter((i) => i.type === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors",
              f === filter ? "border-primary/50 bg-primary/15 text-primary" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {f === "ALL" ? "All" : f.toLowerCase()}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-lg border border-border/70 bg-card/50 p-10 text-center text-sm text-muted-foreground">Nothing here yet.</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((a) => (
            <li key={a.id} className="flex items-start gap-3 rounded-lg border border-border/60 bg-card/50 p-3">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm" style={{ backgroundColor: a.agent ? `${a.agent.color}22` : "var(--muted)" }}>
                {a.agent?.emoji ?? "•"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-foreground/90">{a.message}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{formatRelative(a.createdAt)}</p>
              </div>
              <Badge tone={TYPE_TONE[a.type] ?? "muted"}>{a.type.toLowerCase()}</Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
