"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Circle, Clock, Ban, Zap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PriorityBadge } from "@/components/domain-badges";
import { DeliverableDialog, type DeliverableData } from "@/components/deliverable-dialog";
import { TASK_STATUS, type TaskStatus } from "@/lib/constants";

export type TaskItem = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  deliverable?: DeliverableData | null;
  delegatedBy?: { name: string; emoji: string } | null;
};

const ICONS: Record<TaskStatus, React.ReactNode> = {
  TODO: <Circle className="h-4 w-4 text-muted-foreground" />,
  IN_PROGRESS: <Clock className="h-4 w-4 text-primary" />,
  DONE: <Check className="h-4 w-4 text-success" />,
  BLOCKED: <Ban className="h-4 w-4 text-danger" />,
};

export function TaskList({ tasks }: { tasks: TaskItem[] }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);

  async function setStatus(id: string, status: TaskStatus) {
    setPendingId(id);
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) router.refresh();
    } finally {
      setPendingId(null);
    }
  }

  async function execute(id: string) {
    setWorkingId(id);
    try {
      const res = await fetch(`/api/tasks/${id}/execute`, { method: "POST" });
      if (res.ok) router.refresh();
    } finally {
      setWorkingId(null);
    }
  }

  if (tasks.length === 0) {
    return <p className="text-sm text-muted-foreground">No tasks yet. Approve a proposal to assign work here.</p>;
  }

  return (
    <ul className="divide-y divide-border">
      {tasks.map((t) => (
        <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
          <span>{ICONS[t.status as TaskStatus] ?? ICONS.TODO}</span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className={cn("text-sm font-medium", t.status === "DONE" && "text-muted-foreground")}>{t.title}</p>
              {t.delegatedBy && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground" title={`Delegated by ${t.delegatedBy.name}`}>
                  {t.delegatedBy.emoji} by {t.delegatedBy.name}
                </span>
              )}
            </div>
            {t.description && <p className="truncate text-xs text-muted-foreground">{t.description}</p>}
          </div>
          <PriorityBadge value={t.priority} />

          {t.deliverable ? (
            <DeliverableDialog
              deliverable={t.deliverable}
              trigger={
                <span className="inline-flex h-8 items-center gap-1 rounded-md border border-primary/40 px-3 text-xs font-medium text-accent-foreground hover:bg-muted">
                  View work
                </span>
              }
            />
          ) : (
            <Button size="sm" variant="outline" onClick={() => execute(t.id)} disabled={workingId === t.id}>
              {workingId === t.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
              {workingId === t.id ? "Working…" : "Do this work"}
            </Button>
          )}

          <select
            value={t.status}
            disabled={pendingId === t.id}
            onChange={(e) => setStatus(t.id, e.target.value as TaskStatus)}
            className="rounded-md border border-input bg-card px-2 py-1 text-xs"
          >
            {TASK_STATUS.map((s) => (
              <option key={s} value={s}>{s.replace("_", " ").toLowerCase()}</option>
            ))}
          </select>
        </li>
      ))}
    </ul>
  );
}
