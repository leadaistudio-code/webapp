import Link from "next/link";
import { Rocket, MessageSquare, Network, Mail, BarChart3, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_NAME } from "@/lib/constants";

export const metadata = { title: "Help & docs" };

const STEPS = [
  { t: "Set your company context", b: "Open Company settings and fill in what you do and your goals — agents use this to research and propose relevant work." },
  { t: "Run the daily standup", b: "On the CEO Command Centre, click Run daily standup. Each agent researches and files proposals for your review." },
  { t: "Approve & do it", b: "On a proposal, click Approve & do it — the agent produces the real deliverable, ready to read, copy or download." },
  { t: "Orchestrate the team", b: "Click Orchestrate team and the CEO agent delegates tasks to the right specialists automatically." },
];

const FAQ = [
  { q: "Do I need an OpenAI key?", a: "No — the app runs in demo mode with believable mock output. Add OPENAI_API_KEY in your .env for live AI, web research and richer deliverables." },
  { q: "What's the difference between roles?", a: "Owners and Admins can run agents, approve work and manage the team. Members have read-only access to dashboards and deliverables." },
  { q: "How do agents 'do the work'?", a: "Approving a proposal (or clicking Do this work on a task) has the agent generate the actual work product — a blog post, email sequence, plan, forecast or spec — saved as a deliverable." },
  { q: "Can agents send emails?", a: "They create Gmail drafts for you to review — nothing is ever sent automatically. Connect Gmail under Integrations." },
];

const SHORTCUTS = [
  { icon: MessageSquare, t: "Chat with any agent", b: "Open an agent and chat 1:1 — replies stream live and they can take actions.", href: "/agents" },
  { icon: Network, t: "Team collaboration", b: "Agents delegate work to each other via the CEO.", href: "/dashboard" },
  { icon: Mail, t: "Integrations", b: "Connect Gmail so agents can draft emails.", href: "/integrations" },
  { icon: BarChart3, t: "Performance", b: "Track output, approval rate and utilization.", href: "/performance" },
  { icon: Users, t: "Invite your team", b: "Add colleagues with roles.", href: "/team" },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="rounded-lg border border-primary/30 bg-card/50 p-8 glow">
        <span className="grid h-12 w-12 place-items-center rounded-2xl text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2))]">
          <Rocket className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-3xl font-bold">Getting started with {APP_NAME}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Your AI workforce researches your business, proposes what to do next, and produces the real work once you approve. Here&apos;s how to get value in minutes.
        </p>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-semibold">Four steps to your first deliverable</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <div key={i} className="flex gap-3 rounded-lg border border-border/70 bg-card/50 p-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2))]">{i + 1}</span>
              <div>
                <h3 className="font-medium">{s.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.b}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">Jump to</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUTS.map((s) => (
            <Link key={s.t} href={s.href} className="group rounded-lg border border-border/70 bg-card/50 p-4 transition-all hover:border-primary/40 hover:glow">
              <s.icon className="h-5 w-5 text-primary" />
              <h3 className="mt-2 font-medium">{s.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.b}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">FAQ</h2>
        <div className="space-y-3">
          {FAQ.map((f) => (
            <Card key={f.q}>
              <CardHeader className="pb-1"><CardTitle className="text-sm">{f.q}</CardTitle></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground">{f.a}</p></CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
