# AISOLUTIONDESK — your AI workforce for SMEs

AISOLUTIONDESK is a multi-tenant SaaS that gives a small/medium business a full team of
role-based **AI agents**. Each agent researches your company, surfaces concrete
proposals, and — once the CEO (you) approves — turns them into tracked tasks.
Every agent has its own dashboard of KPIs and daily work.

> **Status:** working skeleton. The full loop (research → proposal → approve →
> task) is wired end-to-end. The **Marketing** agent and the **mock AI provider**
> are fully functional; plug in an OpenAI key for live proposals.

## The team (org chart)

All agents report to the **CEO**:

| Agent | Role | | Agent | Role |
|---|---|---|---|---|
| 👔 Ava | CEO | | 💰 Felix | Finance Controller |
| 🧠 Theo | CTO | | 🛠️ Ivan | IT Support Lead |
| 📈 Sofia | Head of Sales | | 🎨 Gigi | Lead Designer |
| 📣 Maya | Head of Marketing | | 🗂️ Remy | Executive Assistant |
| 🧑‍🤝‍🧑 Hana | Head of People | | 📋 Nova | Operations Assistant |

## Tech stack

- **Next.js 16** (App Router, Turbopack), **React 19**, **TypeScript**
- **Tailwind CSS v4** — dark, glassmorphic UI with animated gradients
- **Framer Motion** (scroll reveals), **Embla** (carousels), **react-markdown** (deliverables)
- **Prisma 6** + **PostgreSQL** (Supabase in production; local Postgres for dev)
- **Custom JWT cookie auth** (`jose` + `bcryptjs`) — multi-tenant, no third party
- **OpenAI** for agent reasoning, with a built-in **mock provider** so it runs key-free
- **Recharts** for KPI charts

## Getting started

```bash
npm install            # also runs `prisma generate`
# Set DATABASE_URL in .env to a Postgres instance first (see Configuration).
npm run db:push        # sync the schema to your database
npm run db:seed        # seed a demo company + 10 agents + proposals
npm run dev            # http://localhost:3000
```

Log in with the seeded demo account:

- **Email:** `demo@jarvis.test`
- **Password:** `password123`

> **Runs key-free.** Without an `OPENAI_API_KEY`, every agent uses a built-in
> **mock provider** — so you can explore the full loop (research → proposal →
> approve → deliverable) without any external service. Add a key to switch to
> live OpenAI reasoning with web search.

## Screenshots

> _TODO: add screenshots/GIFs — the landing page, the CEO Command Centre
> (approval queue), a per-agent dashboard, and a deliverable dialog._

<!--
![Landing](docs/landing.png)
![CEO Command Centre](docs/dashboard.png)
![Deliverable](docs/deliverable.png)
-->

## Configuration

Copy [.env.example](.env.example) to `.env` and fill in. All AI/integration
keys are optional — the app degrades gracefully without them.

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | `file:./dev.db` | Prisma datasource (SQLite local; Postgres in prod) |
| `JWT_SECRET` | yes | — | Signs auth cookies. Generate with `openssl rand -base64 32` |
| `OPENAI_API_KEY` | no | _(mock)_ | Blank → mock provider; set → live OpenAI reasoning |
| `OPENAI_MODEL` | no | `gpt-4o-mini` | Chat + fallback research model |
| `OPENAI_SEARCH_MODEL` | no | `gpt-4o` | Model used when web search is on |
| `OPENAI_WEB_SEARCH` | no | `true` | `false` disables live web search (cheaper) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | no | — | Enables the Gmail "Draft in Gmail" integration |

### Enable live AI (optional)

Set `OPENAI_API_KEY` in `.env` (see [Configuration](#configuration)) and agents
immediately switch from mock to live OpenAI reasoning.

> **Cost note:** with web search on, a full *daily standup* runs all 10 agents
> on `gpt-4o` with live browsing. Seeding (`db:seed`) deliberately skips web
> search to stay cheap; set `OPENAI_WEB_SEARCH="false"` to disable it everywhere.

## How it works

1. **Onboard** — sign up with your company profile (`/register`). AISOLUTIONDESK
   provisions all 10 agents and seeds their KPIs.
2. **Research** — each agent (`POST /api/agents/[key]/run`, or *Run daily
   standup* on the dashboard) reads your company context, **searches the live
   web** (OpenAI Responses API `web_search`, with citations) and files 3
   prioritised **proposals** for review. Falls back to a tool-loop / mock if
   web search is off or unavailable. See [src/lib/agents/engine.ts](src/lib/agents/engine.ts).
3. **Approve** — the **CEO Command Centre** (`/dashboard`) shows every pending
   proposal. Approving one creates a **Task** for the owning agent; declining
   archives it.
4. **Do the work** — approve a proposal with **"Approve & do it"** (or hit
   **"Do this work"** on any task) and the agent actually produces the
   **deliverable** — the real blog post, email sequence, hiring plan, forecast or
   spec — in Markdown, viewable/copyable/downloadable. See
   [src/lib/agents/provider.ts](src/lib/agents/provider.ts) `produceDeliverable`.
5. **Measure** — each agent dashboard (`/agents/[key]`) shows live **KPIs**, a
   task board, and a **"Work delivered"** carousel.
6. **Chat & direct** — chat 1:1 with any agent. Replies **stream
   token-by-token**, and agents use **tools** (`file_proposal`, `create_task`,
   `delegate_task`) to take real action from the conversation.
7. **Orchestrate the team** — hit **"Run team huddle"** on the dashboard
   (`POST /api/orchestrate`, managers only) and the **CEO** reviews the business
   and **delegates tasks across the other agents** — agent-to-agent
   collaboration. Each delegation becomes a Task owned by the target agent and
   attributed to the CEO, with the handoff logged. See `runOrchestration` /
   `orchestrateTeam`. Falls back to mock delegations when no key is set.
8. **Customise** — rename any agent (name + title) in **Settings**; renames
   apply everywhere, including how the agent reasons and introduces itself.
9. **Act on the outside world** — connect **Gmail** in Settings, then hit
   **"Draft in Gmail"** on any deliverable and the agent creates a real draft in
   your inbox (drafts only — nothing is sent automatically).

## Architecture

The core loop, end to end:

```
Company profile ─▶ Agent research ─▶ Proposal ─▶ CEO approves ─▶ Task ─▶ Deliverable
   (Settings)        (engine.ts)      (queue)     (/dashboard)            (Markdown)
```

Agent reasoning resolves through a **graceful fallback chain**, so the app
always produces a result regardless of configuration:

```
web-search research (Responses API + citations)
        └─ fails / disabled ─▶ chat-completions tool loop (file_proposal, create_task)
                 └─ no API key ─▶ mock provider (deterministic, key-free)
```

Key modules: [src/lib/agents/engine.ts](src/lib/agents/engine.ts) (run / standup
/ approve / execute), [src/lib/agents/provider.ts](src/lib/agents/provider.ts)
(OpenAI + mock, `produceDeliverable`), [src/lib/auth.ts](src/lib/auth.ts) (JWT
cookie sessions), [src/lib/provision.ts](src/lib/provision.ts) (spin up 10
agents + KPIs per company).

## Team & collaboration

Beyond the solo CEO flow, you can invite colleagues into a workspace: Settings →
Team sends an invite (`/api/team/invite`), and the recipient accepts via
`/invite/[token]` (`/api/auth/accept-invite`). Members share the company's
agents, proposals, and deliverables.

## Connecting Gmail (optional)

1. In [Google Cloud Console](https://console.cloud.google.com/): create a project,
   enable the **Gmail API**, and configure the OAuth consent screen (External, add
   yourself as a test user).
2. Create an **OAuth 2.0 Client ID** of type **Web application** with this
   Authorized redirect URI: `http://localhost:3000/api/integrations/google/callback`
3. Put the credentials in `.env`:
   ```env
   GOOGLE_CLIENT_ID="...apps.googleusercontent.com"
   GOOGLE_CLIENT_SECRET="..."
   ```
4. Restart `npm run dev`, go to **Settings → Integrations → Connect Gmail**.

Scopes used: `gmail.compose` + `userinfo.email`. Tokens are stored in the
`Integration` table (encrypt at rest before production).

## Project layout

```
prisma/
  schema.prisma          # Company, User, Agent, Proposal, Task, Kpi, Activity
  seed.ts                # demo workspace
src/
  lib/
    agents/
      catalog.ts         # the 10 agent definitions + KPI templates
      provider.ts        # OpenAI + mock proposal generation
      engine.ts          # runAgent / standup / approve / reject
    auth.ts              # JWT cookie sessions
    prisma.ts            # client singleton
    provision.ts         # create agents + KPIs for a new company
    constants.ts         # status/priority/role string unions (app-validated)
  components/            # UI primitives + feature components
  app/
    (auth)/              # login + register
    (app)/               # authenticated app shell
      dashboard/         # CEO command centre (approval queue)
      agents/            # org chart + per-agent dashboards
      settings/          # company profile (agent context)
    api/                 # auth, agents, proposals, tasks, company, standup,
                         # orchestrate, team, deliverables, integrations
```

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run db:push` | Sync the Prisma schema to your Postgres database |
| `npm run db:deploy` | Same as `db:push`, no client regen (used on deploy) |
| `npm run db:seed` | Seed the demo workspace |
| `npm run db:reset` | Wipe + reseed |
| `npm run db:studio` | Open Prisma Studio |
| `npm run create:admin` | Create one owner account from `ADMIN_*` env vars |

## Deployment (Railway + custom domain)

This is a single full-stack Next.js app — UI, API routes, auth, and DB access in
one deployable unit. Deploy it as its own service on a subdomain (e.g.
`app.aisolutiondesk.com`) and link to it from your main site.

1. **Create the service.** In Railway, "New Project → Deploy from GitHub repo"
   and pick this repo. Railway reads [railway.json](railway.json) and builds with
   Nixpacks. On each deploy it runs `npm run db:deploy` (syncs the schema) then
   `npm start`.
2. **Database (Supabase).** In your Supabase project, go to Project Settings →
   Database → "Connection string" and grab **two** URLs: the **Transaction
   pooler** (port 6543) and the **Session pooler / direct** (port 5432). No
   Railway database is needed.
3. **Set environment variables** on the app service:
   - `DATABASE_URL` → Supabase **pooled** URL (6543) + `?pgbouncer=true&connection_limit=1`
   - `DIRECT_URL` → Supabase **direct** URL (5432), used by `db:deploy`/migrations
   - `JWT_SECRET` → a strong secret (`openssl rand -base64 32`)
   - `OPENAI_API_KEY` (optional — omit to run on the mock provider)
   - `ALLOW_REGISTRATION` → `false` (private)
   - See [Configuration](#configuration) for the rest.
4. **Create your owner account** (public sign-up is off). Set `ADMIN_EMAIL` /
   `ADMIN_PASSWORD` (and optionally `ADMIN_NAME` / `ADMIN_COMPANY`) on the
   service, then run `npm run create:admin` once — via Railway's one-off
   command/shell, or locally with `DATABASE_URL` pointed at the Railway DB.
   Remove the `ADMIN_*` vars afterwards.
5. **Custom domain.** Railway service → Settings → Networking → add
   `app.aisolutiondesk.com`. In your DNS provider, add the `CNAME` Railway shows
   you. (Your apex `aisolutiondesk.com` stays on Netlify, untouched.)
6. **Link from the portfolio.** Add a "Login" / "Launch App" button on your
   Netlify site pointing to `https://app.aisolutiondesk.com/login`. The app has
   its own login, so that's the whole integration — no shared-auth wiring.

> **Local dev now uses Postgres too** (the schema's provider is `postgresql`).
> Run a local Postgres — e.g.
> `docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres` — and set
> `DATABASE_URL` accordingly, or just point it at the Railway database.

> **Background runs:** the daily standup is triggered on demand; wire it to a
> cron/queue (e.g. Railway Cron hitting `/api/standup`) for autonomous operation.

## Roadmap / next steps

- Real-time updates (the dashboard currently refreshes on action)
- Billing and usage limits
- Scheduled autonomous standups (wire the standup to a cron/queue)
- More outbound integrations (Drive, Slack, GitHub) beyond Gmail

## Tech constraints

A couple of non-obvious pins worth knowing before you change deps:

- **Prisma is pinned to v6, not v7.** v7 drops the in-schema `url = env(...)`
  workflow in favour of `prisma.config.ts` + driver adapters. Don't bump to 7
  without migrating.
- **status/priority/role are `String` fields**, not Prisma enums, validated by
  unions in [src/lib/constants.ts](src/lib/constants.ts) — a holdover from the
  SQLite era (which had no enums) that the app code relies on.

## Contributing

Issues and PRs welcome. Run `npm run build` before opening a PR to confirm the
production build is clean.

## License

_TODO: add a license (e.g. MIT) — no license file is present yet, so all rights
are currently reserved._
<<<<<<< HEAD
#   a i s o l u t i o n - w e b a p p 
 
=======
#   a i s o l u t i o n - w e b a p p  
>>>>>>> e454bd11d6169a4797ef8cba7d511c8f14c1896c
 #   w e b a p p  
 