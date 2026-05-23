"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DeliverableDialog, DeliverableCard, type DeliverableData } from "@/components/deliverable-dialog";

export function DeliverablesLibrary({ deliverables }: { deliverables: DeliverableData[] }) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return deliverables;
    return deliverables.filter((d) =>
      [d.title, d.kind, d.agentName, d.content].some((f) => f.toLowerCase().includes(term)),
    );
  }, [q, deliverables]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, type, agent or content…" className="pl-9" />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-border/70 bg-card/50 p-10 text-center text-sm text-muted-foreground">
          {deliverables.length === 0
            ? "No deliverables yet. Approve a proposal with “Approve & do it” and your agents' work shows up here."
            : "No deliverables match your search."}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => (
            <DeliverableDialog key={d.id} deliverable={d} trigger={<DeliverableCard deliverable={d} />} />
          ))}
        </div>
      )}
    </div>
  );
}
