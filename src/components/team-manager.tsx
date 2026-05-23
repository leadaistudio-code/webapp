"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus, Copy, Check, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { initials } from "@/lib/utils";

type Member = { id: string; name: string; email: string; role: string };
type Invite = { id: string; email: string; role: string; token: string };

export function TeamManager({
  members,
  invites,
  currentUserId,
}: {
  members: Member[];
  invites: Invite[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [inviting, setInviting] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setInviting(true);
    setError(null);
    setInviteLink(null);
    const res = await fetch("/api/team/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    const data = await res.json();
    setInviting(false);
    if (res.ok) {
      setInviteLink(data.link);
      setEmail("");
      router.refresh();
    } else {
      setError(data.error ?? "Failed to create invite.");
    }
  }

  async function copy(text: string, id: string) {
    await navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1800);
  }

  async function changeRole(id: string, newRole: string) {
    setBusy(id);
    await fetch(`/api/team/members/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });
    setBusy(null);
    router.refresh();
  }

  async function removeMember(id: string) {
    if (!confirm("Remove this member from the workspace?")) return;
    setBusy(id);
    await fetch(`/api/team/members/${id}`, { method: "DELETE" });
    setBusy(null);
    router.refresh();
  }

  async function revoke(id: string) {
    setBusy(id);
    await fetch(`/api/team/invite/${id}/revoke`, { method: "POST" });
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Invite */}
      <form onSubmit={invite} className="flex flex-wrap items-end gap-3 rounded-lg border border-border/70 p-4">
        <div className="flex-1 space-y-1.5">
          <label className="text-sm font-medium">Invite a colleague</label>
          <Input type="email" required placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
          <option value="MEMBER">Member</option>
          <option value="ADMIN">Admin</option>
        </select>
        <Button type="submit" disabled={inviting}>
          {inviting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Send invite
        </Button>
      </form>

      {error && <p className="text-sm text-danger">{error}</p>}
      {inviteLink && (
        <div className="flex items-center gap-2 rounded-md border border-success/40 bg-success/10 p-3 text-sm">
          <span className="shrink-0 text-success">Invite ready — share this link:</span>
          <code className="min-w-0 flex-1 truncate text-xs">{inviteLink}</code>
          <Button size="sm" variant="outline" onClick={() => copy(inviteLink, "new")}>
            {copied === "new" ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />} Copy
          </Button>
        </div>
      )}

      {/* Members */}
      <div>
        <h3 className="mb-2 text-sm font-semibold">Members ({members.length})</h3>
        <ul className="divide-y divide-border rounded-lg border border-border/70">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 p-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">{initials(m.name)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{m.name} {m.id === currentUserId && <span className="text-muted-foreground">(you)</span>}</p>
                <p className="truncate text-xs text-muted-foreground">{m.email}</p>
              </div>
              {m.id === currentUserId || m.role === "OWNER" ? (
                <Badge tone={m.role === "OWNER" ? "primary" : "muted"}>{m.role.toLowerCase()}</Badge>
              ) : (
                <select
                  value={m.role}
                  disabled={busy === m.id}
                  onChange={(e) => changeRole(m.id, e.target.value)}
                  className="h-8 rounded-md border border-input bg-card px-2 text-xs"
                >
                  <option value="ADMIN">admin</option>
                  <option value="MEMBER">member</option>
                </select>
              )}
              {m.id !== currentUserId && m.role !== "OWNER" && (
                <Button size="icon" variant="ghost" onClick={() => removeMember(m.id)} disabled={busy === m.id} title="Remove">
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Pending invites */}
      {invites.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Pending invites ({invites.length})</h3>
          <ul className="divide-y divide-border rounded-lg border border-border/70">
            {invites.map((inv) => (
              <li key={inv.id} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{inv.email}</p>
                  <p className="text-xs text-muted-foreground">invited as {inv.role.toLowerCase()}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => copy(`${origin}/invite/${inv.token}`, inv.id)}>
                  {copied === inv.id ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />} Link
                </Button>
                <Button size="icon" variant="ghost" onClick={() => revoke(inv.id)} disabled={busy === inv.id} title="Revoke">
                  <X className="h-4 w-4 text-danger" />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
