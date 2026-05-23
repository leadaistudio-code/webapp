"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Loader2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PriorityBadge } from "@/components/domain-badges";
import { Badge } from "@/components/ui/badge";

export type ReviewProposal = {
  id: string;
  title: string;
  summary: string;
  rationale: string;
  category: string;
  priority: string;
  agentName: string;
  agentTitle: string;
  agentEmoji: string;
  agentColor: string;
};

export function ProposalReviewCard({ proposal, canApprove = true }: { proposal: ReviewProposal; canApprove?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"execute" | "approve" | "reject" | null>(null);

  async function decide(action: "approve" | "reject", execute = false) {
    setBusy(execute ? "execute" : action);
    try {
      const res = await fetch(`/api/proposals/${proposal.id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(execute ? { execute: true } : {}),
      });
      if (res.ok) router.refresh();
      else setBusy(null);
    } catch {
      setBusy(null);
    }
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full text-base" style={{ backgroundColor: `${proposal.agentColor}1a` }}>
            {proposal.agentEmoji}
          </span>
          <div className="leading-tight">
            <p className="text-sm font-medium">{proposal.agentName}</p>
            <p className="text-xs text-muted-foreground">{proposal.agentTitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PriorityBadge value={proposal.priority} />
          <Badge tone="muted">{proposal.category}</Badge>
        </div>
      </div>

      <h3 className="mt-3 font-semibold">{proposal.title}</h3>
      <p className="mt-1 text-sm text-foreground/90">{proposal.summary}</p>
      <p className="mt-2 text-sm text-muted-foreground"><span className="font-medium text-foreground/70">Why now: </span>{proposal.rationale}</p>

      {!canApprove ? (
        <p className="mt-4 text-xs text-muted-foreground">Awaiting an owner or admin to approve.</p>
      ) : (
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => decide("approve", true)} disabled={busy !== null} title="Approve and have the agent produce the deliverable now">
          {busy === "execute" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
          {busy === "execute" ? "Working…" : "Approve & do it"}
        </Button>
        <Button size="sm" variant="outline" onClick={() => decide("approve")} disabled={busy !== null} title="Approve and add to the task board without doing it yet">
          {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Approve only
        </Button>
        <Button size="sm" variant="ghost" onClick={() => decide("reject")} disabled={busy !== null}>
          {busy === "reject" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
          Decline
        </Button>
      </div>
      )}
    </div>
  );
}
