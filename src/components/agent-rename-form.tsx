"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Row = { key: string; name: string; title: string; emoji: string; color: string };

export function AgentRenameForm({ agents }: { agents: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(agents);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);

  function update(key: string, field: "name" | "title", value: string) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  }

  async function save(row: Row) {
    setSavingKey(row.key);
    setSavedKey(null);
    const res = await fetch(`/api/agents/${row.key}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: row.name, title: row.title }),
    });
    setSavingKey(null);
    if (res.ok) {
      setSavedKey(row.key);
      router.refresh();
      setTimeout(() => setSavedKey((k) => (k === row.key ? null : k)), 2000);
    }
  }

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.key} className="flex items-center gap-3 rounded-md border border-border p-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-lg" style={{ backgroundColor: `${row.color}1a` }}>
            {row.emoji}
          </span>
          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            <Input value={row.name} onChange={(e) => update(row.key, "name", e.target.value)} placeholder="Name" aria-label={`${row.key} name`} />
            <Input value={row.title} onChange={(e) => update(row.key, "title", e.target.value)} placeholder="Title" aria-label={`${row.key} title`} />
          </div>
          <Button size="sm" variant="outline" onClick={() => save(row)} disabled={savingKey === row.key}>
            {savingKey === row.key ? <Loader2 className="h-4 w-4 animate-spin" /> : savedKey === row.key ? <Check className="h-4 w-4 text-success" /> : "Save"}
          </Button>
        </div>
      ))}
    </div>
  );
}
