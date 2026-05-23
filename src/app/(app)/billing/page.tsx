import { redirect } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isManager } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const metadata = { title: "Billing & plan" };
export const dynamic = "force-dynamic";

const PLANS = [
  {
    name: "Starter",
    price: "Free",
    tagline: "Explore your AI team in demo mode.",
    features: ["All 10 agents", "Proposals & approvals", "1 workspace member", "Demo AI (no key needed)"],
    current: true,
  },
  {
    name: "Pro",
    price: "$49",
    period: "/mo",
    tagline: "A working AI team for a growing business.",
    features: ["Everything in Starter", "Live AI + web research", "Gmail drafting", "Up to 5 members", "Unlimited deliverables"],
    highlight: true,
  },
  {
    name: "Business",
    price: "$149",
    period: "/mo",
    tagline: "Scale across your whole company.",
    features: ["Everything in Pro", "Unlimited members", "All integrations", "Priority support", "Custom agents"],
  },
];

export default async function BillingPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!isManager(session.role)) redirect("/dashboard");

  const [members, deliverables] = await Promise.all([
    prisma.user.count({ where: { companyId: session.companyId } }),
    prisma.deliverable.count({ where: { companyId: session.companyId } }),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Billing &amp; plan</h1>
          <p className="text-sm text-muted-foreground">You&apos;re on the <span className="font-medium text-foreground">Starter</span> plan.</p>
        </div>
        <Badge tone="primary"><Sparkles className="h-3 w-3" /> Stripe checkout coming soon</Badge>
      </div>

      {/* Usage */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Usage label="Workspace members" value={members} />
        <Usage label="Deliverables produced" value={deliverables} />
        <Usage label="Current bill" value="$0" />
      </div>

      {/* Plans */}
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <div
            key={p.name}
            className={cn(
              "relative flex flex-col rounded-lg border bg-card/60 p-6 backdrop-blur-sm",
              p.highlight ? "border-primary/50 glow" : "border-border/70",
            )}
          >
            {p.highlight && <span className="absolute -top-3 left-6 rounded-full px-3 py-0.5 text-xs font-semibold text-primary-foreground [background-image:linear-gradient(110deg,var(--grad-1),var(--grad-2))]">Most popular</span>}
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{p.name}</h3>
              {p.current && <Badge tone="success">Current</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
            <p className="mt-4 text-3xl font-bold">
              {p.price}
              {p.period && <span className="text-base font-normal text-muted-foreground">{p.period}</span>}
            </p>
            <ul className="mt-4 flex-1 space-y-2 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {f}
                </li>
              ))}
            </ul>
            <Button className="mt-6 w-full" variant={p.highlight ? "primary" : "outline"} disabled>
              {p.current ? "Your plan" : "Upgrade (soon)"}
            </Button>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Payments aren&apos;t wired up yet. Connect Stripe to enable real subscriptions, metered AI usage, and invoices.
      </p>
    </div>
  );
}

function Usage({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/70 bg-card/60 p-4 backdrop-blur-sm">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}
