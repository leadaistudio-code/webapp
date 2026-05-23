import Link from "next/link";
import { ArrowRight, Sparkles, Bot, Zap, LineChart, ShieldCheck, Wand2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Carousel } from "@/components/ui/carousel";
import { Aurora } from "@/components/ui/aurora";
import { Marquee } from "@/components/ui/marquee";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { AGENT_CATALOG } from "@/lib/agents/catalog";
import { APP_NAME } from "@/lib/constants";
import { getSession } from "@/lib/auth";

const STATS = [
  { value: 10, suffix: "", label: "AI specialists on your team" },
  { value: 24, suffix: "/7", label: "Always researching & working" },
  { value: 3, suffix: " min", label: "From signup to first proposals" },
  { value: 100, suffix: "%", label: "Stays under your approval" },
];

const STEPS = [
  { t: "Describe your company", b: "Your industry, goals and size — that's all the context your agents need." },
  { t: "Agents research & propose", b: "They scan your business and the live web, then file prioritised proposals." },
  { t: "Approve with one tap", b: "Approve and the agent produces the real deliverable — copy, plan, spec or email." },
  { t: "Ship & measure", b: "Track KPIs and finished work rolling up across the whole team." },
];

export default async function Landing() {
  const session = await getSession();
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <Aurora />

      {/* Nav */}
      <header className="sticky top-0 z-30">
        <div className="mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-full glass px-5 py-3">
          <span className="flex items-center gap-2 font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-xl text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2))]">A</span>
            <span className="hidden sm:inline">{APP_NAME}</span>
          </span>
          <nav className="flex items-center gap-2">
            <ThemeToggle />
            {session ? (
              <Link href="/dashboard"><Button size="sm">Open dashboard <ArrowRight className="h-4 w-4" /></Button></Link>
            ) : (
              <>
                <Link href="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
                <Link href="/register"><Button size="sm">Get started</Button></Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto max-w-5xl px-6 pt-20 pb-10 text-center">
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-sm font-medium text-accent-foreground">
            <Sparkles className="h-4 w-4" /> Now with live web research + Gmail drafting
          </span>
        </Reveal>
        <Reveal delay={0.05}>
          <h1 className="mx-auto mt-7 max-w-4xl text-balance text-5xl font-bold leading-[1.03] sm:text-7xl">
            An <span className="gradient-text">AI workforce</span> that actually gets work done.
          </h1>
        </Reveal>
        <Reveal delay={0.12}>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground">
            {APP_NAME} gives your business a CEO agent and a full department of specialists. They research,
            propose what to do next, and — once you approve — produce the real deliverable.
          </p>
        </Reveal>
        <Reveal delay={0.2}>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/register"><Button size="lg">Build your AI team <ArrowRight className="h-4 w-4" /></Button></Link>
            <Link href="/login"><Button size="lg" variant="outline">Try the live demo</Button></Link>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">No credit card. No API key needed to explore.</p>
        </Reveal>
      </section>

      {/* Product preview */}
      <Reveal delay={0.1}>
        <div className="mx-auto w-full max-w-5xl px-6">
          <ProductPreview />
        </div>
      </Reveal>

      {/* Marquee of the roster */}
      <section className="relative mt-16">
        <p className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
          Ten specialists, one command centre
        </p>
        <Marquee>
          {AGENT_CATALOG.map((a) => (
            <div key={a.key} className="flex items-center gap-2 rounded-full glass px-4 py-2 text-sm">
              <span className="grid h-6 w-6 place-items-center rounded-full" style={{ backgroundColor: `${a.color}22` }}>{a.emoji}</span>
              <span className="font-medium">{a.name}</span>
              <span className="text-muted-foreground">· {a.title}</span>
            </div>
          ))}
        </Marquee>
      </section>

      {/* Stats */}
      <section className="mx-auto mt-20 max-w-5xl px-6">
        <div className="grid grid-cols-2 gap-4 rounded-lg border border-border/60 bg-card/40 p-6 backdrop-blur-sm sm:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-4xl font-bold gradient-text">
                <AnimatedCounter value={s.value} suffix={s.suffix} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bento features */}
      <section className="mx-auto mt-24 max-w-6xl px-6">
        <Reveal>
          <h2 className="text-center text-4xl font-bold">Everything your team needs to <span className="gradient-text">run itself</span>.</h2>
        </Reveal>
        <Stagger className="mt-10 grid auto-rows-[minmax(0,1fr)] grid-cols-1 gap-4 md:grid-cols-3">
          {/* Big feature */}
          <StaggerItem className="md:col-span-2 md:row-span-2">
            <SpotlightCard className="flex h-full flex-col justify-between p-8">
              <div>
                <span className="grid h-12 w-12 place-items-center rounded-2xl text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2))]">
                  <Zap className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-2xl font-bold">They don&apos;t just plan — they do the work</h3>
                <p className="mt-2 max-w-md text-muted-foreground">
                  Approve a proposal and the agent produces the real deliverable: the blog post, the email
                  sequence, the hiring plan, the forecast or the spec — ready to use, copy or download.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {["Blog post", "Email sequence", "Hiring plan", "Forecast", "Tech spec", "Brand brief"].map((k) => (
                  <span key={k} className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">{k}</span>
                ))}
              </div>
            </SpotlightCard>
          </StaggerItem>

          <BentoCard icon={<Bot className="h-5 w-5" />} title="A full team, day one" body="Ten role-based agents provisioned the moment you sign up." />
          <BentoCard icon={<Sparkles className="h-5 w-5" />} title="Live web research" body="Agents browse the web and cite sources in their proposals." />
          <BentoCard icon={<ShieldCheck className="h-5 w-5" />} title="You stay in control" body="Nothing ships without your one-tap approval." />
          <BentoCard icon={<Mail className="h-5 w-5" />} title="Acts on the outside world" body="Turn any deliverable into a real Gmail draft." />
          <BentoCard icon={<LineChart className="h-5 w-5" />} title="KPIs that tell the story" body="Live metrics and finished work per agent." />
          <BentoCard icon={<Wand2 className="h-5 w-5" />} title="Make it yours" body="Rename agents, set goals, chat 1:1 — replies stream live." />
        </Stagger>
      </section>

      {/* Agent showcase */}
      <section className="mx-auto mt-24 w-full max-w-6xl px-6">
        <Reveal>
          <h2 className="mb-8 text-center text-4xl font-bold">Meet your org chart</h2>
        </Reveal>
        <Carousel autoplay options={{ align: "center" }}>
          {AGENT_CATALOG.map((a) => (
            <div key={a.key} className="min-w-0 flex-[0_0_72%] sm:flex-[0_0_40%] lg:flex-[0_0_24%]">
              <SpotlightCard className="h-full p-6 text-center">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl text-3xl" style={{ backgroundColor: `${a.color}22`, boxShadow: `0 0 36px -6px ${a.color}` }}>
                  {a.emoji}
                </div>
                <div className="mt-4 font-semibold">{a.name}</div>
                <div className="text-xs text-muted-foreground">{a.title}</div>
                <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{a.description}</p>
              </SpotlightCard>
            </div>
          ))}
        </Carousel>
      </section>

      {/* How it works */}
      <section className="mx-auto mt-24 max-w-5xl px-6">
        <Reveal><h2 className="text-center text-4xl font-bold">From idea to done in four steps</h2></Reveal>
        <Stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <StaggerItem key={i}>
              <div className="relative h-full rounded-lg border border-border/60 bg-card/50 p-5 backdrop-blur-sm">
                <span className="grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2))]">{i + 1}</span>
                <h3 className="mt-4 font-semibold">{s.t}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.b}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* CTA */}
      <section className="mx-auto mt-24 mb-10 max-w-5xl px-6">
        <Reveal>
          <div className="conic-ring relative overflow-hidden rounded-lg border border-primary/30 bg-card/50 px-6 py-16 text-center glow">
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
            <h3 className="relative text-3xl font-bold sm:text-4xl">Put your AI team to work today.</h3>
            <p className="relative mx-auto mt-3 max-w-md text-muted-foreground">Set up in under a minute. Explore free in demo mode.</p>
            <div className="relative mt-7 flex justify-center">
              <Link href="/register"><Button size="lg">Get started free <ArrowRight className="h-4 w-4" /></Button></Link>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
        {APP_NAME} — your AI workforce, reporting for duty.
      </footer>
    </div>
  );
}

function BentoCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <StaggerItem className="h-full">
      <SpotlightCard className="h-full p-6">
        <span className="grid h-11 w-11 place-items-center rounded-xl text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2))]">{icon}</span>
        <h3 className="mt-4 font-semibold">{title}</h3>
        <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
      </SpotlightCard>
    </StaggerItem>
  );
}

/** A faux command-centre screenshot built from divs. */
function ProductPreview() {
  const team = AGENT_CATALOG.slice(0, 6);
  return (
    <div className="conic-ring rounded-lg border border-border/70 bg-card/60 p-2 shadow-2xl backdrop-blur-xl">
      <div className="overflow-hidden rounded-md border border-border/60 bg-background/60">
        {/* window bar */}
        <div className="flex items-center gap-2 border-b border-border/60 px-4 py-2.5">
          <span className="h-3 w-3 rounded-full bg-rose-400/80" />
          <span className="h-3 w-3 rounded-full bg-amber-400/80" />
          <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
          <span className="ml-3 text-xs text-muted-foreground">CEO Command Centre</span>
        </div>
        <div className="grid grid-cols-[auto_1fr] gap-0">
          {/* mini sidebar */}
          <div className="hidden flex-col gap-2 border-r border-border/60 p-3 sm:flex">
            {team.map((a) => (
              <span key={a.key} className="grid h-8 w-8 place-items-center rounded-lg text-sm animate-float" style={{ backgroundColor: `${a.color}22`, animationDelay: `${team.indexOf(a) * 0.4}s` }}>{a.emoji}</span>
            ))}
          </div>
          {/* main */}
          <div className="space-y-3 p-4">
            <div className="grid grid-cols-3 gap-2">
              {[["Awaiting", "6"], ["Delivered", "23"], ["In progress", "4"]].map(([l, v]) => (
                <div key={l} className="rounded-md border border-border/60 bg-card/60 p-2.5">
                  <p className="text-[10px] text-muted-foreground">{l}</p>
                  <p className="text-lg font-bold">{v}</p>
                </div>
              ))}
            </div>
            {[
              { e: "📣", t: "Launch a 5-part nurture email sequence", p: "HIGH" },
              { e: "📈", t: "Re-engage 12 stalled opportunities", p: "MED" },
            ].map((row) => (
              <div key={row.t} className="flex items-center gap-3 rounded-md border border-border/60 bg-card/60 p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-sm">{row.e}</span>
                <p className="flex-1 truncate text-sm">{row.t}</p>
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">{row.p}</span>
                <span className="hidden rounded-md px-2 py-1 text-[10px] font-medium text-primary-foreground [background-image:linear-gradient(110deg,var(--grad-1),var(--grad-2))] sm:inline">Approve &amp; do it</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
