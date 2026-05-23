import OpenAI from "openai";
import type { Priority } from "../constants";

export type CompanyContext = {
  name: string;
  industry?: string | null;
  description?: string | null;
  goals?: string | null;
  size?: string | null;
};

/** Identity an agent uses when reasoning — sourced from the DB row so renames apply. */
export type AgentProfile = {
  key: string;
  name: string;
  title: string;
  department: string;
  /** what this role focuses on (from the catalog) */
  focus: string;
};

export type GeneratedProposal = {
  title: string;
  summary: string;
  rationale: string;
  category: string;
  priority: Priority;
};

export type GenerateResult = {
  proposals: GeneratedProposal[];
  /** short situation analysis the agent reasoned through, if any */
  brief?: string;
  source: "openai" | "mock";
};

/** A tool the chat agent decided to invoke; executed by the caller against the DB. */
export type ChatAction = { name: "file_proposal" | "create_task" | "delegate_task"; args: Record<string, unknown>; result: string };
export type ChatResult = { reply: string; actions: ChatAction[]; source: "openai" | "mock" };

/** Caller-supplied executor that performs a tool call and returns a short result string. */
export type ToolExecutor = (call: { name: string; args: Record<string, unknown> }) => Promise<string>;

const PRIORITIES: Priority[] = ["LOW", "MEDIUM", "HIGH"];
function coercePriority(value: unknown): Priority {
  const v = String(value ?? "").toUpperCase();
  return (PRIORITIES as string[]).includes(v) ? (v as Priority) : "MEDIUM";
}

function client(): OpenAI | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key ? new OpenAI({ apiKey: key }) : null;
}
function model() {
  return process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
}

function companyBlock(c: CompanyContext): string {
  return [
    `Company: ${c.name}`,
    c.industry ? `Industry: ${c.industry}` : null,
    c.size ? `Size: ${c.size}` : null,
    c.description ? `About: ${c.description}` : null,
    c.goals ? `Current goals: ${c.goals}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

function persona(agent: AgentProfile, company: CompanyContext): string {
  return [
    `You are ${agent.name}, the ${agent.title} of "${company.name}".`,
    `Department: ${agent.department}. You report to the CEO.`,
    `Your focus: ${agent.focus}`,
  ].join("\n");
}

const fileProposalTool = {
  type: "function" as const,
  function: {
    name: "file_proposal",
    description:
      "File a concrete, actionable proposal for the CEO to approve. Call once per proposal.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Short action title (<= 80 chars)" },
        summary: { type: "string", description: "1-2 sentences: WHAT to do" },
        rationale: { type: "string", description: "1-2 sentences: WHY it matters now" },
        category: { type: "string", description: 'Short tag, e.g. "campaign", "hiring"' },
        priority: { type: "string", enum: ["LOW", "MEDIUM", "HIGH"] },
      },
      required: ["title", "summary", "rationale", "priority"],
    },
  },
};

/**
 * Tool-using research: the agent reasons about the business, then files exactly
 * three proposals via the file_proposal tool. Falls back to a mock with no key.
 */
export async function generateProposals(
  agent: AgentProfile,
  company: CompanyContext,
  recentTitles: string[],
): Promise<GenerateResult> {
  const ai = client();
  if (!ai) return { proposals: mockProposals(agent, company), source: "mock" };

  try {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: [
          persona(agent, company),
          "Research the business and decide the three highest-leverage actions to take right now.",
          "First, briefly state your reasoning in 1-2 sentences. Then call file_proposal exactly three times — one per proposal.",
          "Proposals must be specific to THIS company, not generic advice.",
          recentTitles.length
            ? `Do not duplicate these recent proposals: ${recentTitles.join("; ")}`
            : "",
        ]
          .filter(Boolean)
          .join("\n"),
      },
      { role: "user", content: companyBlock(company) },
    ];

    const proposals: GeneratedProposal[] = [];
    let brief = "";

    for (let turn = 0; turn < 5 && proposals.length < 3; turn++) {
      const completion = await ai.chat.completions.create({
        model: model(),
        temperature: 0.7,
        messages,
        tools: [fileProposalTool],
        tool_choice: turn === 0 ? "auto" : "auto",
      });
      const msg = completion.choices[0]?.message;
      if (!msg) break;
      if (msg.content && !brief) brief = msg.content.trim();
      messages.push(msg);

      const calls = msg.tool_calls?.filter((c) => c.type === "function") ?? [];
      if (calls.length === 0) break;

      for (const call of calls) {
        if (call.type !== "function") continue;
        let ok = false;
        try {
          const a = JSON.parse(call.function.arguments || "{}");
          if (a.title && a.summary) {
            proposals.push({
              title: String(a.title).slice(0, 120),
              summary: String(a.summary),
              rationale: String(a.rationale ?? ""),
              category: String(a.category ?? "general").slice(0, 40),
              priority: coercePriority(a.priority),
            });
            ok = true;
          }
        } catch {
          /* ignore malformed args */
        }
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify({ ok, filed: proposals.length }),
        });
      }
    }

    if (proposals.length === 0) {
      return { proposals: mockProposals(agent, company), source: "mock" };
    }
    return { proposals: proposals.slice(0, 3), brief: brief || undefined, source: "openai" };
  } catch (err) {
    console.error("[provider] research failed, falling back to mock:", err);
    return { proposals: mockProposals(agent, company), source: "mock" };
  }
}

const createTaskTool = {
  type: "function" as const,
  function: {
    name: "create_task",
    description: "Add a task to your own task board (work you will carry out).",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        priority: { type: "string", enum: ["LOW", "MEDIUM", "HIGH"] },
      },
      required: ["title"],
    },
  },
};

/** A teammate the current agent can hand work to. */
export type RosterMember = { key: string; name: string; title: string; department: string };

function delegateTaskTool(roster: RosterMember[]) {
  return {
    type: "function" as const,
    function: {
      name: "delegate_task",
      description: "Hand a concrete task to a teammate by their key. Use when another specialist is the right owner.",
      parameters: {
        type: "object",
        properties: {
          to_agent: { type: "string", enum: roster.map((r) => r.key), description: "teammate key" },
          title: { type: "string", description: "what they should do (<= 80 chars)" },
          description: { type: "string" },
          priority: { type: "string", enum: ["LOW", "MEDIUM", "HIGH"] },
        },
        required: ["to_agent", "title"],
      },
    },
  };
}

function chatTools(roster: RosterMember[]) {
  return roster.length
    ? [fileProposalTool, createTaskTool, delegateTaskTool(roster)]
    : [fileProposalTool, createTaskTool];
}

function rosterText(roster: RosterMember[]) {
  return roster.map((r) => `- ${r.key}: ${r.name}, ${r.title} (${r.department})`).join("\n");
}

/**
 * 1:1 chat with an agent. The agent can take real actions via tools, which are
 * executed by `execute` (the caller persists them). Falls back to a mock chat.
 */
export async function chatWithAgent(
  agent: AgentProfile,
  company: CompanyContext,
  history: { role: "user" | "assistant"; content: string }[],
  userMessage: string,
  execute: ToolExecutor,
  roster: RosterMember[] = [],
): Promise<ChatResult> {
  const ai = client();
  if (!ai) return mockChat(agent, userMessage, execute);

  try {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: [
          persona(agent, company),
          `Business context:\n${companyBlock(company)}`,
          roster.length ? `Your teammates (delegate by key):\n${rosterText(roster)}` : "",
          "You are chatting 1:1 with the CEO. Be concise, practical and specific.",
          "Use your tools when asked to act: file_proposal (needs CEO approval), create_task (work you'll do yourself), or delegate_task (hand it to the right teammate). After acting, confirm in one short sentence.",
        ].filter(Boolean).join("\n\n"),
      },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: userMessage },
    ];

    const actions: ChatAction[] = [];
    let reply = "";

    for (let turn = 0; turn < 6; turn++) {
      const completion = await ai.chat.completions.create({
        model: model(),
        temperature: 0.6,
        messages,
        tools: chatTools(roster),
      });
      const msg = completion.choices[0]?.message;
      if (!msg) break;
      messages.push(msg);

      const calls = msg.tool_calls?.filter((c) => c.type === "function") ?? [];
      if (calls.length === 0) {
        reply = (msg.content ?? "").trim();
        break;
      }
      for (const call of calls) {
        if (call.type !== "function") continue;
        let args: Record<string, unknown> = {};
        try {
          args = JSON.parse(call.function.arguments || "{}");
        } catch {
          /* ignore */
        }
        const result = await execute({ name: call.function.name, args });
        actions.push({ name: call.function.name as ChatAction["name"], args, result });
        messages.push({ role: "tool", tool_call_id: call.id, content: result });
      }
    }

    if (!reply) {
      reply = actions.length
        ? "Done — I've taken care of that."
        : "I'm not sure how to help with that yet.";
    }
    return { reply, actions, source: "openai" };
  } catch (err) {
    console.error("[provider] chat failed, falling back to mock:", err);
    return mockChat(agent, userMessage, execute);
  }
}

/** Event emitted while streaming a chat turn. */
export type ChatStreamEvent =
  | { type: "delta"; text: string }
  | { type: "action"; name: string; args: Record<string, unknown> }
  | { type: "meta"; source: "openai" | "mock" };

/**
 * Streaming variant of {@link chatWithAgent}. Yields text deltas as they
 * arrive and executes tool calls between turns. Falls back to a one-shot mock.
 */
export async function* streamChat(
  agent: AgentProfile,
  company: CompanyContext,
  history: { role: "user" | "assistant"; content: string }[],
  userMessage: string,
  execute: ToolExecutor,
  roster: RosterMember[] = [],
): AsyncGenerator<ChatStreamEvent> {
  const ai = client();
  if (!ai) {
    const m = await mockChat(agent, userMessage, execute);
    yield { type: "meta", source: "mock" };
    for (const a of m.actions) yield { type: "action", name: a.name, args: a.args };
    yield { type: "delta", text: m.reply };
    return;
  }

  yield { type: "meta", source: "openai" };
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    {
      role: "system",
      content: [
        persona(agent, company),
        `Business context:\n${companyBlock(company)}`,
        roster.length ? `Your teammates (delegate by key):\n${rosterText(roster)}` : "",
        "You are chatting 1:1 with the CEO. Be concise, practical and specific.",
        "Use your tools when asked to act: file_proposal (needs CEO approval), create_task (work you'll do yourself), or delegate_task (hand it to the right teammate). After acting, confirm in one short sentence.",
      ].filter(Boolean).join("\n\n"),
    },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: userMessage },
  ];

  for (let turn = 0; turn < 6; turn++) {
    const stream = await ai.chat.completions.create({
      model: model(),
      temperature: 0.6,
      messages,
      tools: chatTools(roster),
      stream: true,
    });

    let content = "";
    const acc: Record<number, { id: string; name: string; args: string }> = {};

    for await (const chunk of stream) {
      const choice = chunk.choices[0];
      const delta = choice?.delta;
      if (delta?.content) {
        content += delta.content;
        yield { type: "delta", text: delta.content };
      }
      for (const tc of delta?.tool_calls ?? []) {
        const idx = tc.index;
        acc[idx] ??= { id: "", name: "", args: "" };
        if (tc.id) acc[idx].id = tc.id;
        if (tc.function?.name) acc[idx].name += tc.function.name;
        if (tc.function?.arguments) acc[idx].args += tc.function.arguments;
      }
    }

    const calls = Object.values(acc).filter((c) => c.name);
    if (calls.length === 0) return; // streamed the final reply already

    messages.push({
      role: "assistant",
      content: content || null,
      tool_calls: calls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.args } })),
    });
    for (const c of calls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(c.args || "{}");
      } catch {
        /* ignore */
      }
      const result = await execute({ name: c.name, args });
      yield { type: "action", name: c.name, args };
      messages.push({ role: "tool", tool_call_id: c.id, content: result });
    }
  }
}

export type SearchResult = GenerateResult & { sources?: string[] };

/**
 * Web-search-backed research via the Responses API. The agent can browse the
 * live web (built-in web_search tool) and then files proposals via the
 * file_proposal function tool. Throws on failure so the caller can fall back.
 */
export async function researchWithWebSearch(
  agent: AgentProfile,
  company: CompanyContext,
  recentTitles: string[],
): Promise<SearchResult> {
  const ai = client();
  if (!ai) throw new Error("no api key");
  const searchModel = process.env.OPENAI_SEARCH_MODEL?.trim() || "gpt-4o";

  // Responses API uses a flat function-tool shape (no nested "function" key).
  const fileProposalFn = {
    type: "function" as const,
    name: "file_proposal",
    description: "File a concrete, actionable proposal for the CEO to approve. Call once per proposal.",
    parameters: fileProposalTool.function.parameters,
  };
  const tools = [{ type: "web_search" as const }, fileProposalFn];

  const instructions = [
    persona(agent, company),
    "Search the web for recent, relevant information (trends, competitors, benchmarks) for this company, then decide the three highest-leverage actions.",
    "Briefly summarise what you found, then call file_proposal exactly three times. Proposals must be specific to THIS company.",
    recentTitles.length ? `Do not duplicate: ${recentTitles.join("; ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  /* eslint-disable @typescript-eslint/no-explicit-any */
  let response: any = await ai.responses.create({
    model: searchModel,
    tools: tools as any,
    input: [
      { role: "system", content: instructions },
      { role: "user", content: companyBlock(company) },
    ],
  });

  const proposals: GeneratedProposal[] = [];
  const sources = new Set<string>();
  let brief = "";

  for (let turn = 0; turn < 4 && proposals.length < 3; turn++) {
    const output: any[] = response.output ?? [];
    for (const item of output) {
      if (item.type === "message" && Array.isArray(item.content)) {
        for (const c of item.content) {
          if (c.type === "output_text") {
            if (!brief && c.text) brief = String(c.text).trim();
            for (const ann of c.annotations ?? []) {
              if (ann.type === "url_citation" && ann.url) sources.add(ann.url);
            }
          }
        }
      }
    }

    const fnCalls = output.filter((o) => o.type === "function_call");
    if (fnCalls.length === 0) break;

    const followups: any[] = [];
    for (const fc of fnCalls) {
      let ok = false;
      try {
        const a = JSON.parse(fc.arguments || "{}");
        if (a.title && a.summary) {
          proposals.push({
            title: String(a.title).slice(0, 120),
            summary: String(a.summary),
            rationale: String(a.rationale ?? ""),
            category: String(a.category ?? "general").slice(0, 40),
            priority: coercePriority(a.priority),
          });
          ok = true;
        }
      } catch {
        /* ignore */
      }
      followups.push({ type: "function_call_output", call_id: fc.call_id, output: JSON.stringify({ ok, filed: proposals.length }) });
    }

    response = await ai.responses.create({
      model: searchModel,
      tools: tools as any,
      previous_response_id: response.id,
      input: followups,
    });
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  if (proposals.length === 0) throw new Error("web-search research produced no proposals");
  return { proposals: proposals.slice(0, 3), brief: brief || undefined, source: "openai", sources: [...sources] };
}

export type Deliverable = { title: string; kind: string; content: string; source: "openai" | "mock" };

/**
 * The agent actually DOES the task and returns a complete, ready-to-use work
 * product in Markdown (e.g. the blog post itself, the email sequence, the plan).
 */
export async function produceDeliverable(
  agent: AgentProfile,
  company: CompanyContext,
  task: { title: string; description?: string | null },
): Promise<Deliverable> {
  const ai = client();
  if (!ai) return mockDeliverable(agent, task);

  try {
    const completion = await ai.chat.completions.create({
      model: model(),
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: [
            persona(agent, company),
            `Business context:\n${companyBlock(company)}`,
            "You have been assigned a task. Actually DO it now and produce the complete, polished, ready-to-use work product — not a description of what you would do.",
            'Return JSON: {"kind": "<short label e.g. Blog post, Email sequence, Hiring plan, Forecast, Spec, Brief>", "content": "<the full deliverable in GitHub-flavoured Markdown>"}.',
            "The content must be substantial and immediately usable: real copy, real numbers/structure, real steps — as if a senior professional handed it over.",
          ].join("\n\n"),
        },
        {
          role: "user",
          content: `Task: ${task.title}${task.description ? `\nDetails: ${task.description}` : ""}`,
        },
      ],
    });
    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as { kind?: string; content?: string };
    const content = (parsed.content ?? "").trim();
    if (!content) return mockDeliverable(agent, task);
    return {
      title: task.title,
      kind: String(parsed.kind ?? "Document").slice(0, 40),
      content,
      source: "openai",
    };
  } catch (err) {
    console.error("[provider] produceDeliverable failed, using mock:", err);
    return mockDeliverable(agent, task);
  }
}

function mockDeliverable(agent: AgentProfile, task: { title: string; description?: string | null }): Deliverable {
  const content = [
    `# ${task.title}`,
    "",
    `_Prepared by ${agent.name}, ${agent.title} — demo mode. Add an OpenAI key for a fully written deliverable._`,
    "",
    "## Summary",
    task.description || `A concrete plan to deliver "${task.title}".`,
    "",
    "## Steps",
    "1. Define the goal and success metric.",
    "2. Draft the first version of the work.",
    "3. Review against our company context and refine.",
    "4. Ship and measure the impact.",
    "",
    "## Next actions",
    "- [ ] Assign an owner and due date",
    "- [ ] Share for feedback",
    "- [ ] Track the KPI it moves",
  ].join("\n");
  return { title: task.title, kind: "Plan", content, source: "mock" };
}

export type Delegation = { to_agent: string; title: string; description?: string; priority: Priority };

/**
 * The CEO agent reviews the business and delegates concrete tasks to the right
 * specialists via the delegate_task tool — agent-to-agent collaboration.
 */
export async function orchestrateTeam(
  ceo: AgentProfile,
  company: CompanyContext,
  roster: RosterMember[],
): Promise<{ delegations: Delegation[]; brief?: string; source: "openai" | "mock" }> {
  const ai = client();
  if (!ai || roster.length === 0) return { delegations: mockDelegations(roster, company), source: "mock" };

  try {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: [
          persona(ceo, company),
          `Your team — delegate using these keys:\n${rosterText(roster)}`,
          "As CEO, look across the whole business and delegate 4–6 concrete, high-leverage tasks to the RIGHT specialists (ideally one per teammate). Briefly state your reasoning in 1 sentence, then call delegate_task once per task and stop.",
        ].join("\n\n"),
      },
      { role: "user", content: companyBlock(company) },
    ];

    const delegations: Delegation[] = [];
    let brief = "";
    const tool = delegateTaskTool(roster);

    for (let turn = 0; turn < 6 && delegations.length < 6; turn++) {
      const completion = await ai.chat.completions.create({
        model: model(),
        temperature: 0.6,
        messages,
        tools: [tool],
      });
      const msg = completion.choices[0]?.message;
      if (!msg) break;
      if (msg.content && !brief) brief = msg.content.trim();
      messages.push(msg);

      const calls = msg.tool_calls?.filter((c) => c.type === "function") ?? [];
      if (calls.length === 0) break;
      for (const call of calls) {
        if (call.type !== "function") continue;
        let ok = false;
        try {
          const a = JSON.parse(call.function.arguments || "{}");
          if (a.to_agent && a.title && roster.some((r) => r.key === a.to_agent)) {
            delegations.push({
              to_agent: String(a.to_agent),
              title: String(a.title).slice(0, 120),
              description: a.description ? String(a.description) : undefined,
              priority: coercePriority(a.priority),
            });
            ok = true;
          }
        } catch {
          /* ignore */
        }
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify({ ok, assigned: delegations.length }) });
      }
    }

    if (delegations.length === 0) return { delegations: mockDelegations(roster, company), source: "mock" };
    return { delegations: delegations.slice(0, 8), brief: brief || undefined, source: "openai" };
  } catch (err) {
    console.error("[provider] orchestrate failed, using mock:", err);
    return { delegations: mockDelegations(roster, company), source: "mock" };
  }
}

function mockDelegations(roster: RosterMember[], c: CompanyContext): Delegation[] {
  const ideas: Record<string, string> = {
    sales: `Build a 5-touch outbound sequence for ${c.name}'s ideal customer`,
    marketing: "Draft an SEO content plan for this quarter",
    finance: "Produce a 12-month cash-flow forecast",
    hr: "Create a 30-60-90 day onboarding plan",
    cto: "Draft the technical roadmap for next quarter",
    it: "Roll out SSO + 2FA across our tools",
    graphics: "Design a refreshed brand kit",
    assistant1: "Set up a CEO follow-up tracker",
    assistant2: "Compile a competitor brief",
  };
  return roster
    .filter((r) => r.key !== "ceo")
    .slice(0, 5)
    .map((r) => ({ to_agent: r.key, title: ideas[r.key] ?? `Advance ${r.department} priorities this week`, priority: "MEDIUM" as Priority }));
}

// --- Mock provider -------------------------------------------------------

type Tmpl = GeneratedProposal;
function templates(agent: AgentProfile, c: CompanyContext): Tmpl[] {
  const name = c.name;
  const ind = c.industry || "your industry";
  const map: Record<string, Tmpl[]> = {
    ceo: [
      { title: "Set this quarter's top 3 priorities", summary: `Define and broadcast ${name}'s three most important objectives for the quarter.`, rationale: "Focus prevents the team from spreading thin across competing initiatives.", category: "strategy", priority: "HIGH" },
      { title: "Weekly cross-department sync", summary: "Stand up a 30-min weekly review where each agent reports progress and blockers.", rationale: "Tightens the feedback loop between departments and surfaces risks early.", category: "operations", priority: "MEDIUM" },
    ],
    cto: [
      { title: "Adopt CI/CD with automated tests", summary: `Introduce a deployment pipeline so ${name} ships safely and often.`, rationale: "Reduces release risk and frees engineers from manual deploys.", category: "engineering", priority: "HIGH" },
      { title: "Quarterly security review", summary: "Run a dependency, access, and secrets audit across the stack.", rationale: `Security incidents are costly and erode trust in ${ind}.`, category: "security", priority: "MEDIUM" },
      { title: "Tech-debt budget", summary: "Reserve 20% of engineering time for paying down debt.", rationale: "Unchecked debt slows every future feature.", category: "engineering", priority: "LOW" },
    ],
    sales: [
      { title: "Launch a 5-touch outbound sequence", summary: `Build a targeted outreach sequence for ${name}'s ideal customer in ${ind}.`, rationale: "A structured cadence lifts reply rates and keeps pipeline full.", category: "outbound", priority: "HIGH" },
      { title: "Re-engage cold opportunities", summary: "Win back deals that stalled in the last 90 days with a tailored offer.", rationale: "Reviving warm-ish leads is cheaper than sourcing new ones.", category: "pipeline", priority: "MEDIUM" },
      { title: "Tighten the qualification criteria", summary: "Adopt a clear ICP scorecard before booking demos.", rationale: "Better qualification raises win rate and saves rep time.", category: "process", priority: "LOW" },
    ],
    marketing: [
      { title: "Publish an SEO content cluster", summary: `Create a pillar page plus 4 articles around a high-intent topic in ${ind}.`, rationale: "Organic search compounds and lowers customer acquisition cost over time.", category: "content", priority: "HIGH" },
      { title: "Launch a referral campaign", summary: `Offer existing ${name} customers an incentive to refer peers.`, rationale: "Referrals convert higher and cost less than paid channels.", category: "campaign", priority: "MEDIUM" },
      { title: "A/B test the homepage hero", summary: "Test two value-proposition headlines to lift conversion.", rationale: "Small messaging wins multiply across all incoming traffic.", category: "growth", priority: "LOW" },
    ],
    hr: [
      { title: "Standardise onboarding", summary: `Build a 30-60-90 day onboarding plan for new ${name} hires.`, rationale: "Structured onboarding speeds time-to-productivity and improves retention.", category: "onboarding", priority: "HIGH" },
      { title: "Run an engagement pulse survey", summary: "Send a short anonymous survey to gauge team morale.", rationale: "Early signals on morale prevent costly attrition.", category: "culture", priority: "MEDIUM" },
      { title: "Document the hiring pipeline", summary: "Define stages and SLAs for every open role.", rationale: "A clear pipeline shortens time-to-hire.", category: "hiring", priority: "LOW" },
    ],
    finance: [
      { title: "Build a 12-month cash-flow forecast", summary: `Model ${name}'s runway under base and downside scenarios.`, rationale: "Knowing your runway turns surprises into decisions.", category: "cashflow", priority: "HIGH" },
      { title: "Chase overdue invoices", summary: "Automate reminders for receivables past 30 days.", rationale: "Faster collection directly improves cash position.", category: "receivables", priority: "MEDIUM" },
      { title: "Review SaaS subscriptions", summary: "Audit recurring tools and cut unused seats.", rationale: "Subscription creep quietly inflates the burn rate.", category: "costs", priority: "LOW" },
    ],
    it: [
      { title: "Enforce SSO and 2FA", summary: `Roll out single sign-on and mandatory 2FA across ${name}'s tools.`, rationale: "Account takeover is the most common breach vector.", category: "security", priority: "HIGH" },
      { title: "Create a self-serve help centre", summary: "Document the top 10 recurring support requests.", rationale: "Deflecting common tickets frees IT for higher-value work.", category: "support", priority: "MEDIUM" },
      { title: "Standardise device setup", summary: "Create a baseline image and checklist for new laptops.", rationale: "Consistent provisioning reduces support load and risk.", category: "devices", priority: "LOW" },
    ],
    graphics: [
      { title: "Build a brand kit", summary: `Codify ${name}'s colours, type, and logo usage into a shared kit.`, rationale: "A single source of truth keeps every asset on-brand.", category: "brand", priority: "HIGH" },
      { title: "Create a social template set", summary: "Design reusable templates for posts, ads, and stories.", rationale: "Templates cut turnaround time dramatically.", category: "social", priority: "MEDIUM" },
      { title: "Refresh the pitch deck", summary: "Modernise the sales/investor deck visuals.", rationale: "A polished deck raises perceived credibility.", category: "collateral", priority: "LOW" },
    ],
    assistant1: [
      { title: "Set up a follow-up tracker", summary: "Centralise every CEO commitment and its due date.", rationale: "Nothing slips when follow-ups live in one place.", category: "coordination", priority: "MEDIUM" },
      { title: "Prep weekly meeting briefs", summary: "Draft agendas and context one day before each meeting.", rationale: "Prepared meetings are shorter and more decisive.", category: "scheduling", priority: "LOW" },
    ],
    assistant2: [
      { title: "Compile a competitor brief", summary: `Research the top 5 competitors in ${ind} and summarise positioning.`, rationale: "Knowing the field sharpens every strategic decision.", category: "research", priority: "MEDIUM" },
      { title: "Clear the operational backlog", summary: "Triage and knock out the oldest open admin tasks.", rationale: "A clean backlog keeps the team unblocked.", category: "operations", priority: "LOW" },
    ],
  };
  return map[agent.key] ?? [];
}

function mockProposals(agent: AgentProfile, c: CompanyContext): GeneratedProposal[] {
  return [...templates(agent, c)].sort(() => Math.random() - 0.5).slice(0, 3);
}

async function mockChat(agent: AgentProfile, userMessage: string, execute: ToolExecutor): Promise<ChatResult> {
  const actions: ChatAction[] = [];
  const actionable = /\b(draft|create|make|build|write|plan|prepare|set up|launch|add|do|fix|review|research)\b/i.test(userMessage);
  if (actionable) {
    const title = userMessage.length > 80 ? userMessage.slice(0, 77) + "…" : userMessage;
    const result = await execute({ name: "create_task", args: { title, priority: "MEDIUM" } });
    actions.push({ name: "create_task", args: { title }, result });
    return {
      reply: `On it — I've added "${title}" to my task board. (Demo mode: connect OpenAI for full reasoning.)`,
      actions,
      source: "mock",
    };
  }
  return {
    reply: `Hi, ${agent.name} here (${agent.title}). In demo mode I give canned replies — add an OpenAI key in Settings and I'll reason live, research, and take actions for you.`,
    actions,
    source: "mock",
  };
}
