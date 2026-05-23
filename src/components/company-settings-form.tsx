"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

type Company = {
  name: string;
  industry: string | null;
  size: string | null;
  website: string | null;
  description: string | null;
  goals: string | null;
};

export function CompanySettingsForm({ company }: { company: Company }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const payload = Object.fromEntries(new FormData(e.currentTarget).entries());
    const res = await fetch("/api/company", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2500);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Company name</Label>
          <Input id="name" name="name" defaultValue={company.name} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="industry">Industry</Label>
          <Input id="industry" name="industry" defaultValue={company.industry ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="size">Team size</Label>
          <Input id="size" name="size" defaultValue={company.size ?? ""} placeholder="11-50" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="website">Website</Label>
          <Input id="website" name="website" defaultValue={company.website ?? ""} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="description">What does your company do?</Label>
        <Textarea id="description" name="description" defaultValue={company.description ?? ""} className="min-h-[100px]" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="goals">Current goals</Label>
        <Textarea id="goals" name="goals" defaultValue={company.goals ?? ""} />
        <p className="text-xs text-muted-foreground">Agents use this context to research and propose work. The more detail, the sharper their proposals.</p>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saved && <Check className="h-4 w-4" />}
          {saved ? "Saved" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
