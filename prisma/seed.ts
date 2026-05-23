// Seed a fully-populated demo workspace.
// Run: npm run db:seed   (or npm run db:reset to wipe + reseed)
// DATABASE_URL comes from .env via the `--env-file-if-exists` flag on the
// npm script (or from the environment in CI/prod).
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Add it to .env (Postgres connection string).");
}
// Keep seeding cheap: skip live web-search (gpt-4o browsing for all 10 agents).
// Real runs from the UI still use web search per OPENAI_WEB_SEARCH.
process.env.OPENAI_WEB_SEARCH = "false";

import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { AGENT_CATALOG } from "../src/lib/agents/catalog";
import { provisionCompany } from "../src/lib/provision";
import { runDailyStandup } from "../src/lib/agents/engine";
import { isoDay } from "../src/lib/utils";

const DEMO_EMAIL = "demo@jarvis.test";
const DEMO_PASSWORD = "password123";

async function main() {
  // Reset the demo workspace for idempotency.
  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    await prisma.company.delete({ where: { id: existing.companyId } });
    console.log("• cleared previous demo workspace");
  }

  const company = await prisma.company.create({
    data: {
      name: "Northwind Robotics",
      industry: "B2B SaaS · Industrial automation",
      size: "11-50",
      website: "https://northwind.example",
      description:
        "Northwind Robotics builds affordable warehouse automation software for mid-sized logistics companies. ~30 staff, growing 8% MoM, expanding from the UK into the EU.",
      goals:
        "Hit $1M ARR this year, expand into Germany and the Netherlands, and reach 18 months of runway.",
    },
  });
  console.log(`• created company: ${company.name}`);

  await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      name: "Aryan Rawat",
      role: "OWNER",
      companyId: company.id,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
    },
  });
  console.log(`• created owner: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);

  await provisionCompany(company.id);
  console.log(`• provisioned ${AGENT_CATALOG.length} agents + KPIs`);

  // Give each non-CEO agent a couple of completed/in-progress tasks so the
  // dashboards look alive on first load.
  const agents = await prisma.agent.findMany({ where: { companyId: company.id } });
  const today = isoDay();
  for (const agent of agents) {
    if (agent.key === "ceo") continue;
    await prisma.task.createMany({
      data: [
        {
          companyId: company.id,
          agentId: agent.id,
          title: `Daily ${agent.department} review`,
          description: "Reviewed metrics and flagged anything off-track.",
          status: "DONE",
          priority: "MEDIUM",
          completedAt: new Date(),
        },
        {
          companyId: company.id,
          agentId: agent.id,
          title: `Prepare ${agent.department} update for CEO`,
          status: "IN_PROGRESS",
          priority: "MEDIUM",
        },
      ],
    });
    await prisma.activity.create({
      data: {
        companyId: company.id,
        agentId: agent.id,
        type: "INFO",
        message: `${agent.name} completed their daily ${agent.department.toLowerCase()} review (${today}).`,
      },
    });
  }
  console.log("• seeded starter tasks + activity");

  // Have every agent file fresh proposals for the CEO to review.
  const results = await runDailyStandup(company.id);
  const total = results.reduce((n, r) => n + r.count, 0);
  const source = results.find((r) => "source" in r && r.source === "openai")
    ? "OpenAI"
    : "mock";
  console.log(`• ran daily standup → ${total} proposals filed (${source} provider)`);

  console.log("\n✅ Seed complete. Log in at /login with the demo account above.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
