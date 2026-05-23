import { prisma } from "./prisma";
import { AGENT_CATALOG } from "./agents/catalog";
import { isoDay } from "./utils";

function seededValue([min, max]: [number, number]): number {
  const v = min + Math.random() * (max - min);
  return Math.round(v * 10) / 10;
}

/**
 * Create the full agent roster + today's KPI snapshot for a company.
 * Idempotent-ish: skips if agents already exist. Used by signup and seeding.
 */
export async function provisionCompany(companyId: string) {
  const existing = await prisma.agent.count({ where: { companyId } });
  if (existing > 0) return;

  // Pass 1: create every agent.
  await prisma.agent.createMany({
    data: AGENT_CATALOG.map((d) => ({
      companyId,
      key: d.key,
      name: d.name,
      title: d.title,
      department: d.department,
      description: d.description,
      emoji: d.emoji,
      color: d.color,
    })),
  });

  const agents = await prisma.agent.findMany({ where: { companyId } });
  const byKey = new Map(agents.map((a) => [a.key, a]));

  // Pass 2: wire the org chart (reportsTo) and seed KPIs.
  const today = isoDay();
  for (const def of AGENT_CATALOG) {
    const agent = byKey.get(def.key)!;
    if (def.reportsTo) {
      const boss = byKey.get(def.reportsTo);
      if (boss) {
        await prisma.agent.update({
          where: { id: agent.id },
          data: { reportsToId: boss.id },
        });
      }
    }
    await prisma.kpi.createMany({
      data: def.kpis.map((k) => ({
        companyId,
        agentId: agent.id,
        name: k.name,
        unit: k.unit,
        target: k.target,
        value: seededValue(k.seed),
        period: today,
      })),
    });
  }
}
