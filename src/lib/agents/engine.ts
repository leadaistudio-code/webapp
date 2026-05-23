import { prisma } from "../prisma";
import { getAgentDef } from "./catalog";
import {
  generateProposals,
  researchWithWebSearch,
  chatWithAgent,
  streamChat,
  produceDeliverable,
  orchestrateTeam,
  type AgentProfile,
  type ToolExecutor,
  type ChatStreamEvent,
  type RosterMember,
} from "./provider";
import { coercePriorityValue } from "./util";
import { summarize } from "../utils";

// Read at call time (not module load) so scripts can toggle it before running.
const webSearchEnabled = () => process.env.OPENAI_WEB_SEARCH !== "false";

type AgentRow = { id: string; key: string; name: string; title: string; department: string };

/** Build the reasoning identity from the DB row (so renames apply) + catalog focus. */
function profileFor(agent: AgentRow): AgentProfile {
  const def = getAgentDef(agent.key);
  return {
    key: agent.key,
    name: agent.name,
    title: agent.title,
    department: agent.department,
    focus: def?.focus ?? `${agent.department} responsibilities`,
  };
}

async function companyContext(companyId: string) {
  const c = await prisma.company.findUniqueOrThrow({ where: { id: companyId } });
  return { name: c.name, industry: c.industry, description: c.description, goals: c.goals, size: c.size };
}

/**
 * Have one agent research the company and file fresh proposals for CEO review.
 */
export async function runAgent(companyId: string, agentKey: string) {
  const agent = await prisma.agent.findUniqueOrThrow({
    where: { companyId_key: { companyId, key: agentKey } },
  });

  const recent = await prisma.proposal.findMany({
    where: { agentId: agent.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { title: true },
  });

  const profile = profileFor(agent);
  const company = await companyContext(companyId);
  const recentTitles = recent.map((r) => r.title);

  // Prefer live web-search research; fall back to the tool-loop / mock provider.
  let proposals, brief, source, sources: string[] | undefined;
  try {
    if (!webSearchEnabled() || !process.env.OPENAI_API_KEY?.trim()) throw new Error("skip");
    ({ proposals, brief, source, sources } = await researchWithWebSearch(profile, company, recentTitles));
  } catch {
    ({ proposals, brief, source } = await generateProposals(profile, company, recentTitles));
  }

  const created = await prisma.$transaction(async (tx) => {
    const rows = await Promise.all(
      proposals.map((p) =>
        tx.proposal.create({
          data: {
            companyId,
            agentId: agent.id,
            title: p.title,
            summary: p.summary,
            rationale: p.rationale,
            category: p.category,
            priority: p.priority,
            status: "PENDING",
          },
        }),
      ),
    );
    await tx.activity.create({
      data: {
        companyId,
        agentId: agent.id,
        type: "REPORT",
        message:
          (brief ? `${agent.name}: ${summarize(brief, 200)} ` : `${agent.name} researched the business. `) +
          `Filed ${rows.length} proposal${rows.length === 1 ? "" : "s"}${source === "mock" ? " (demo mode)" : ""}` +
          (sources && sources.length ? ` · ${sources.length} web source${sources.length === 1 ? "" : "s"} cited.` : "."),
      },
    });
    return rows;
  });

  return { proposals: created, source };
}

/** Run every active agent for a company — the "daily standup". */
export async function runDailyStandup(companyId: string) {
  const agents = await prisma.agent.findMany({
    where: { companyId, isActive: true },
    select: { key: true },
  });
  const results = [];
  for (const a of agents) {
    try {
      const r = await runAgent(companyId, a.key);
      results.push({ key: a.key, count: r.proposals.length, source: r.source });
    } catch (e) {
      console.error(`standup failed for ${a.key}`, e);
      results.push({ key: a.key, count: 0, error: true });
    }
  }
  return results;
}

type ChatAgent = { id: string; key: string; name: string; title: string; department: string };

/** Tool executor for chat: the agent's tools, scoped to this company + agent. */
function buildExecutor(companyId: string, agent: ChatAgent): ToolExecutor {
  return async ({ name, args }) => {
    if (name === "file_proposal") {
      const p = await prisma.proposal.create({
        data: {
          companyId,
          agentId: agent.id,
          title: String(args.title ?? "Untitled").slice(0, 120),
          summary: String(args.summary ?? ""),
          rationale: String(args.rationale ?? ""),
          category: String(args.category ?? "general").slice(0, 40),
          priority: coercePriorityValue(args.priority),
          status: "PENDING",
        },
      });
      await prisma.activity.create({
        data: { companyId, agentId: agent.id, type: "PROPOSAL", message: `${agent.name} filed a proposal from chat: "${p.title}".` },
      });
      return JSON.stringify({ ok: true, proposalId: p.id, note: "Sent to CEO for approval." });
    }
    if (name === "create_task") {
      const t = await prisma.task.create({
        data: {
          companyId,
          agentId: agent.id,
          title: String(args.title ?? "Untitled").slice(0, 120),
          description: args.description ? String(args.description) : null,
          priority: coercePriorityValue(args.priority),
          status: "TODO",
        },
      });
      await prisma.activity.create({
        data: { companyId, agentId: agent.id, type: "TASK", message: `${agent.name} added a task from chat: "${t.title}".` },
      });
      return JSON.stringify({ ok: true, taskId: t.id });
    }
    if (name === "delegate_task") {
      const targetKey = String(args.to_agent ?? "");
      const target = await prisma.agent.findUnique({ where: { companyId_key: { companyId, key: targetKey } } });
      if (!target || target.id === agent.id) return JSON.stringify({ ok: false, error: "unknown teammate" });
      const t = await prisma.task.create({
        data: {
          companyId,
          agentId: target.id,
          delegatedByAgentId: agent.id,
          title: String(args.title ?? "Untitled").slice(0, 120),
          description: args.description ? String(args.description) : null,
          priority: coercePriorityValue(args.priority),
          status: "TODO",
        },
      });
      await prisma.activity.create({
        data: { companyId, agentId: target.id, type: "TASK", message: `${agent.name} delegated "${t.title}" to ${target.name}.` },
      });
      return JSON.stringify({ ok: true, taskId: t.id, assignedTo: target.name });
    }
    return JSON.stringify({ ok: false, error: "unknown tool" });
  };
}

/** Teammates the given agent can delegate to (everyone else in the company). */
async function rosterFor(companyId: string, excludeAgentId?: string): Promise<RosterMember[]> {
  const agents = await prisma.agent.findMany({
    where: { companyId, isActive: true },
    select: { id: true, key: true, name: true, title: true, department: true },
  });
  return agents
    .filter((a) => a.id !== excludeAgentId)
    .map(({ key, name, title, department }) => ({ key, name, title, department }));
}

async function loadChatContext(companyId: string, agentKey: string, userMessage: string) {
  const agent = await prisma.agent.findUniqueOrThrow({
    where: { companyId_key: { companyId, key: agentKey } },
  });
  const history = await prisma.chatMessage.findMany({
    where: { agentId: agent.id },
    orderBy: { createdAt: "asc" },
    take: 20,
    select: { role: true, content: true },
  });
  await prisma.chatMessage.create({
    data: { companyId, agentId: agent.id, role: "user", content: userMessage },
  });
  return {
    agent,
    history: history.map((h) => ({ role: h.role as "user" | "assistant", content: h.content })),
    company: await companyContext(companyId),
  };
}

/**
 * 1:1 chat with an agent (non-streaming). Persists the exchange and lets the
 * agent take real actions via tool calls.
 */
export async function chatWithAgentService(companyId: string, agentKey: string, userMessage: string) {
  const { agent, history, company } = await loadChatContext(companyId, agentKey, userMessage);
  const roster = await rosterFor(companyId, agent.id);
  const result = await chatWithAgent(profileFor(agent), company, history, userMessage, buildExecutor(companyId, agent), roster);
  await prisma.chatMessage.create({
    data: { companyId, agentId: agent.id, role: "assistant", content: result.reply },
  });
  return result;
}

/**
 * Streaming 1:1 chat. Yields {@link ChatStreamEvent}s as they arrive and
 * persists the full assistant reply once the stream completes.
 */
export async function* chatWithAgentServiceStream(
  companyId: string,
  agentKey: string,
  userMessage: string,
): AsyncGenerator<ChatStreamEvent> {
  const { agent, history, company } = await loadChatContext(companyId, agentKey, userMessage);
  const roster = await rosterFor(companyId, agent.id);
  let full = "";
  for await (const ev of streamChat(profileFor(agent), company, history, userMessage, buildExecutor(companyId, agent), roster)) {
    if (ev.type === "delta") full += ev.text;
    yield ev;
  }
  await prisma.chatMessage.create({
    data: { companyId, agentId: agent.id, role: "assistant", content: full || "(no response)" },
  });
}

/**
 * The CEO agent reviews the business and delegates tasks across the team —
 * agent-to-agent collaboration. Creates a Task per delegation (owned by the
 * target agent, attributed to the CEO) and logs the handoffs.
 */
export async function runOrchestration(companyId: string) {
  const ceo = await prisma.agent.findUniqueOrThrow({
    where: { companyId_key: { companyId, key: "ceo" } },
  });
  const roster = await rosterFor(companyId, ceo.id);
  const company = await companyContext(companyId);

  const { delegations, brief, source } = await orchestrateTeam(profileFor(ceo), company, roster);

  const byKey = new Map(
    (await prisma.agent.findMany({ where: { companyId }, select: { id: true, key: true, name: true } })).map((a) => [a.key, a]),
  );

  let created = 0;
  await prisma.$transaction(async (tx) => {
    for (const d of delegations) {
      const target = byKey.get(d.to_agent);
      if (!target || target.id === ceo.id) continue;
      await tx.task.create({
        data: {
          companyId,
          agentId: target.id,
          delegatedByAgentId: ceo.id,
          title: d.title,
          description: d.description ?? null,
          priority: d.priority,
          status: "TODO",
        },
      });
      await tx.activity.create({
        data: { companyId, agentId: target.id, type: "TASK", message: `${ceo.name} (CEO) delegated "${d.title}" to ${target.name}.` },
      });
      created++;
    }
    await tx.activity.create({
      data: {
        companyId,
        agentId: ceo.id,
        type: "REPORT",
        message: `${ceo.name} ran a team huddle and delegated ${created} task${created === 1 ? "" : "s"} across the team${source === "mock" ? " (demo mode)" : ""}.`,
      },
    });
  });

  return { count: created, brief, source };
}

/**
 * CEO approves a proposal → spin up a Task for the owning agent and log it.
 */
export async function approveProposal(companyId: string, proposalId: string, userId: string, note?: string) {
  const proposal = await prisma.proposal.findFirstOrThrow({
    where: { id: proposalId, companyId },
    include: { agent: true },
  });
  if (proposal.status !== "PENDING") throw new Error("Proposal already decided");

  return prisma.$transaction(async (tx) => {
    const updated = await tx.proposal.update({
      where: { id: proposalId },
      data: { status: "APPROVED", decidedById: userId, decidedAt: new Date(), decisionNote: note },
    });
    const task = await tx.task.create({
      data: {
        companyId,
        agentId: proposal.agentId,
        title: proposal.title,
        description: proposal.summary,
        priority: proposal.priority,
        status: "TODO",
        proposalId: proposal.id,
      },
    });
    await tx.activity.create({
      data: {
        companyId,
        agentId: proposal.agentId,
        type: "TASK",
        message: `CEO approved "${proposal.title}". ${proposal.agent.name} added it to their tasks.`,
      },
    });
    return { proposal: updated, task };
  });
}

/**
 * The agent actually does the task: produces a real deliverable, attaches it,
 * and marks the task DONE. This is the "agents actually work" step.
 */
export async function executeTask(companyId: string, taskId: string) {
  const task = await prisma.task.findFirstOrThrow({
    where: { id: taskId, companyId },
    include: { agent: true },
  });

  await prisma.task.update({ where: { id: task.id }, data: { status: "IN_PROGRESS" } });

  const work = await produceDeliverable(
    profileFor(task.agent),
    await companyContext(companyId),
    { title: task.title, description: task.description },
  );

  const deliverable = await prisma.$transaction(async (tx) => {
    const d = await tx.deliverable.create({
      data: {
        companyId,
        agentId: task.agentId,
        taskId: task.id,
        title: work.title,
        kind: work.kind,
        content: work.content,
        source: work.source,
      },
    });
    await tx.task.update({
      where: { id: task.id },
      data: { status: "DONE", completedAt: new Date() },
    });
    await tx.activity.create({
      data: {
        companyId,
        agentId: task.agentId,
        type: "TASK",
        message: `${task.agent.name} completed "${task.title}" and delivered a ${work.kind.toLowerCase()}${work.source === "mock" ? " (demo mode)" : ""}.`,
      },
    });
    return d;
  });

  return { deliverable, source: work.source };
}

/** Approve a proposal and immediately have the agent do the work. */
export async function approveAndExecuteProposal(companyId: string, proposalId: string, userId: string, note?: string) {
  const { task } = await approveProposal(companyId, proposalId, userId, note);
  const { deliverable } = await executeTask(companyId, task.id);
  return { taskId: task.id, deliverableId: deliverable.id };
}

export async function rejectProposal(companyId: string, proposalId: string, userId: string, note?: string) {
  const proposal = await prisma.proposal.findFirstOrThrow({
    where: { id: proposalId, companyId },
    include: { agent: true },
  });
  if (proposal.status !== "PENDING") throw new Error("Proposal already decided");

  return prisma.$transaction(async (tx) => {
    const updated = await tx.proposal.update({
      where: { id: proposalId },
      data: { status: "REJECTED", decidedById: userId, decidedAt: new Date(), decisionNote: note },
    });
    await tx.activity.create({
      data: { companyId, agentId: proposal.agentId, type: "INFO", message: `CEO declined "${proposal.title}".` },
    });
    return { proposal: updated };
  });
}
