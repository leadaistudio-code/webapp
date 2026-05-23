"use client";

import { useState, useEffect } from "react";
import { X, Copy, Check, Download, FileText, Mail, Loader2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Markdown } from "@/components/ui/markdown";
import { cn } from "@/lib/utils";

export type DeliverableData = {
  id: string;
  title: string;
  kind: string;
  content: string;
  agentName: string;
  agentEmoji: string;
  createdAt: string;
};

export function DeliverableDialog({
  deliverable,
  trigger,
}: {
  deliverable: DeliverableData;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [emailResult, setEmailResult] = useState<{ ok: boolean; text: string; url?: string } | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("keydown", onKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  async function copy() {
    await navigator.clipboard.writeText(deliverable.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function draftEmail() {
    setEmailing(true);
    setEmailResult(null);
    try {
      const res = await fetch(`/api/deliverables/${deliverable.id}/email`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const data = await res.json();
      if (res.ok) setEmailResult({ ok: true, text: "Draft created in Gmail.", url: data.url });
      else setEmailResult({ ok: false, text: data.error?.includes("not connected") ? "Connect Gmail in Settings first." : data.error ?? "Failed to create draft." });
    } catch {
      setEmailResult({ ok: false, text: "Network error." });
    } finally {
      setEmailing(false);
    }
  }

  function download() {
    const blob = new Blob([deliverable.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${deliverable.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="block w-full text-left">
        {trigger}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className={cn("relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col rounded-lg border border-border bg-card shadow-2xl")}>
            <div className="flex items-start justify-between gap-3 border-b border-border p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-lg">{deliverable.agentEmoji}</span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold">{deliverable.title}</h2>
                    <Badge tone="primary">{deliverable.kind}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Delivered by {deliverable.agentName}</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6">
              <Markdown>{deliverable.content}</Markdown>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border p-4">
              {emailResult && (
                <span className={`mr-auto text-xs ${emailResult.ok ? "text-success" : "text-danger"}`}>
                  {emailResult.text}{" "}
                  {emailResult.url && (
                    <a href={emailResult.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                      Open Gmail <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </span>
              )}
              <Button size="sm" variant="outline" onClick={copy}>
                {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button size="sm" variant="outline" onClick={download}>
                <Download className="h-4 w-4" /> Download .md
              </Button>
              <Button size="sm" onClick={draftEmail} disabled={emailing}>
                {emailing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                Draft in Gmail
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Compact card used as the dialog trigger inside lists/carousels. */
export function DeliverableCard({ deliverable }: { deliverable: DeliverableData }) {
  return (
    <div className="group h-full rounded-lg border border-border/70 bg-card/60 p-4 transition-all hover:border-primary/40 hover:glow">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-sm">{deliverable.agentEmoji}</span>
        <Badge tone="primary">{deliverable.kind}</Badge>
      </div>
      <p className="mt-3 line-clamp-2 font-medium">{deliverable.title}</p>
      <p className="mt-2 line-clamp-3 text-xs text-muted-foreground">
        {deliverable.content.replace(/[#*_`>-]/g, "").slice(0, 160)}…
      </p>
      <p className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent-foreground">
        <FileText className="h-3.5 w-3.5" /> Open deliverable
      </p>
    </div>
  );
}
