"use client";

import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string; pending?: boolean };

export function AgentChat({
  agentKey,
  agentName,
  agentEmoji,
  agentColor,
  initial,
}: {
  agentKey: string;
  agentName: string;
  agentEmoji: string;
  agentColor: string;
  initial: { role: "user" | "assistant"; content: string }[];
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Replace the trailing (assistant) message via an updater.
  function updateLast(fn: (m: Msg) => Msg) {
    setMessages((ms) => ms.map((m, i) => (i === ms.length - 1 ? fn(m) : m)));
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);
    setMessages((m) => [...m, { role: "user", content: text }, { role: "assistant", content: "", pending: true }]);

    let actedOnData = false;
    try {
      const res = await fetch(`/api/agents/${agentKey}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        updateLast(() => ({ role: "assistant", content: data.error ?? "Something went wrong." }));
        return;
      }

      // Parse the newline-delimited JSON event stream.
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let firstDelta = true;

      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line) continue;
          let ev: { type: string; text?: string; message?: string };
          try {
            ev = JSON.parse(line);
          } catch {
            continue;
          }
          if (ev.type === "delta" && ev.text) {
            if (firstDelta) {
              firstDelta = false;
              updateLast(() => ({ role: "assistant", content: ev.text! }));
            } else {
              updateLast((m) => ({ role: "assistant", content: m.content + ev.text! }));
            }
          } else if (ev.type === "action") {
            actedOnData = true;
            updateLast((m) => (m.pending ? { role: "assistant", content: "…", pending: true } : m));
          } else if (ev.type === "error") {
            updateLast(() => ({ role: "assistant", content: ev.message ?? "Chat failed." }));
          }
        }
      }
      updateLast((m) => (m.pending || !m.content ? { role: "assistant", content: m.content || "Done." } : m));
    } catch {
      updateLast(() => ({ role: "assistant", content: "Network error." }));
    } finally {
      setSending(false);
      if (actedOnData) router.refresh();
    }
  }

  return (
    <div className="flex h-[480px] flex-col">
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Ask {agentName} to research something, draft a plan, or create a task.
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-2", m.role === "user" && "flex-row-reverse")}>
            {m.role === "assistant" && (
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm" style={{ backgroundColor: `${agentColor}1a` }}>
                {agentEmoji}
              </span>
            )}
            <div
              className={cn(
                "max-w-[80%] rounded-2xl px-3 py-2 text-sm",
                m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
              )}
            >
              {m.pending ? <Loader2 className="h-4 w-4 animate-spin" /> : m.content}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={send} className="mt-3 flex gap-2 border-t border-border pt-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Message ${agentName}…`}
          className="flex-1 rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          disabled={sending}
        />
        <Button type="submit" size="icon" disabled={sending || !input.trim()}>
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </div>
  );
}
