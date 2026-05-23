// The org chart. Each entry defines one AI agent: who they are, what they
// optimise for, the KPIs shown on their dashboard, and the system prompt that
// steers their research + proposals. Seeding creates one Agent row per company
// from this catalog.

export type KpiTemplate = {
  name: string;
  unit: string;
  target: number;
  /** seed range [min, max] for a believable starting value */
  seed: [number, number];
};

export type AgentDef = {
  key: string;
  name: string;
  title: string;
  department: string;
  emoji: string;
  color: string;
  /** key of the agent this one reports to, or null for the top of the chart */
  reportsTo: string | null;
  description: string;
  /** what this agent should focus on when researching the company */
  focus: string;
  kpis: KpiTemplate[];
};

export const CEO_KEY = "ceo";

export const AGENT_CATALOG: AgentDef[] = [
  {
    key: "ceo",
    name: "Ava",
    title: "Chief Executive Officer",
    department: "Executive",
    emoji: "👔",
    color: "#4f46e5",
    reportsTo: null,
    description:
      "Sets company direction, reviews every agent's proposals, and approves the actions that move the business forward.",
    focus:
      "company-wide strategy, prioritisation across departments, risk, and approving or rejecting proposals from the team.",
    kpis: [
      { name: "Proposals reviewed", unit: "", target: 20, seed: [4, 16] },
      { name: "Approval rate", unit: "%", target: 70, seed: [40, 85] },
      { name: "Active initiatives", unit: "", target: 8, seed: [2, 8] },
      { name: "Team output", unit: "tasks", target: 40, seed: [10, 35] },
    ],
  },
  {
    key: "cto",
    name: "Theo",
    title: "Chief Technology Officer",
    department: "Technology",
    emoji: "🧠",
    color: "#0ea5e9",
    reportsTo: "ceo",
    description:
      "Owns the technical roadmap, architecture decisions, and engineering velocity.",
    focus:
      "product/tech roadmap, build-vs-buy decisions, technical debt, security, and engineering throughput.",
    kpis: [
      { name: "Roadmap items shipped", unit: "", target: 6, seed: [1, 5] },
      { name: "Uptime", unit: "%", target: 99.9, seed: [98, 100] },
      { name: "Open tech-debt items", unit: "", target: 10, seed: [5, 25] },
      { name: "Deploy frequency", unit: "/wk", target: 10, seed: [2, 12] },
    ],
  },
  {
    key: "sales",
    name: "Sofia",
    title: "Head of Sales",
    department: "Sales",
    emoji: "📈",
    color: "#16a34a",
    reportsTo: "ceo",
    description:
      "Drives revenue: pipeline generation, deal progression, and closing.",
    focus:
      "lead generation, pipeline health, conversion rates, outreach sequences, and revenue targets.",
    kpis: [
      { name: "Pipeline value", unit: "$k", target: 250, seed: [40, 220] },
      { name: "Deals closed", unit: "", target: 12, seed: [1, 9] },
      { name: "Win rate", unit: "%", target: 30, seed: [12, 35] },
      { name: "New leads", unit: "", target: 80, seed: [10, 70] },
    ],
  },
  {
    key: "marketing",
    name: "Maya",
    title: "Head of Marketing",
    department: "Marketing",
    emoji: "📣",
    color: "#db2777",
    reportsTo: "ceo",
    description:
      "Builds demand and brand: campaigns, content, SEO, and channel performance.",
    focus:
      "demand generation, content strategy, SEO, social channels, brand positioning, and campaign ROI.",
    kpis: [
      { name: "Website visits", unit: "", target: 20000, seed: [2000, 18000] },
      { name: "MQLs", unit: "", target: 150, seed: [20, 130] },
      { name: "Content published", unit: "", target: 12, seed: [1, 10] },
      { name: "CAC", unit: "$", target: 120, seed: [80, 300] },
    ],
  },
  {
    key: "hr",
    name: "Hana",
    title: "Head of People",
    department: "People & HR",
    emoji: "🧑‍🤝‍🧑",
    color: "#f59e0b",
    reportsTo: "ceo",
    description:
      "Looks after hiring, onboarding, culture, and team wellbeing.",
    focus:
      "recruitment pipeline, onboarding, policies, employee satisfaction, and retention.",
    kpis: [
      { name: "Open roles", unit: "", target: 3, seed: [1, 6] },
      { name: "Time to hire", unit: "days", target: 25, seed: [18, 45] },
      { name: "eNPS", unit: "", target: 40, seed: [10, 50] },
      { name: "Onboardings", unit: "", target: 4, seed: [0, 4] },
    ],
  },
  {
    key: "finance",
    name: "Felix",
    title: "Finance Controller",
    department: "Finance",
    emoji: "💰",
    color: "#0d9488",
    reportsTo: "ceo",
    description:
      "Keeps the books healthy: budgeting, cash flow, invoicing, and forecasts.",
    focus:
      "cash flow, runway, budgeting, expense control, invoicing, and financial forecasting.",
    kpis: [
      { name: "Runway", unit: "mo", target: 18, seed: [6, 20] },
      { name: "Burn rate", unit: "$k/mo", target: 50, seed: [30, 120] },
      { name: "Overdue invoices", unit: "", target: 0, seed: [0, 8] },
      { name: "Gross margin", unit: "%", target: 70, seed: [45, 75] },
    ],
  },
  {
    key: "it",
    name: "Ivan",
    title: "IT Support Lead",
    department: "IT Support",
    emoji: "🛠️",
    color: "#64748b",
    reportsTo: "ceo",
    description:
      "Keeps the team productive: tickets, access, devices, and tooling.",
    focus:
      "support tickets, SaaS/license management, security hygiene, device provisioning, and uptime of internal tools.",
    kpis: [
      { name: "Open tickets", unit: "", target: 5, seed: [2, 20] },
      { name: "Avg resolution", unit: "h", target: 4, seed: [2, 12] },
      { name: "SaaS spend", unit: "$k/mo", target: 8, seed: [4, 18] },
      { name: "CSAT", unit: "%", target: 90, seed: [70, 96] },
    ],
  },
  {
    key: "graphics",
    name: "Gigi",
    title: "Lead Designer",
    department: "Creative",
    emoji: "🎨",
    color: "#9333ea",
    reportsTo: "ceo",
    description:
      "Produces digital graphics: brand assets, social creative, and design systems.",
    focus:
      "brand consistency, social and ad creative, design system, and turnaround on design requests.",
    kpis: [
      { name: "Assets delivered", unit: "", target: 30, seed: [5, 28] },
      { name: "Avg turnaround", unit: "h", target: 24, seed: [8, 48] },
      { name: "Requests in queue", unit: "", target: 5, seed: [1, 15] },
      { name: "Brand-kit usage", unit: "%", target: 90, seed: [60, 95] },
    ],
  },
  {
    key: "assistant1",
    name: "Remy",
    title: "Executive Assistant",
    department: "Operations",
    emoji: "🗂️",
    color: "#e11d48",
    reportsTo: "ceo",
    description:
      "Keeps the CEO organised: scheduling, follow-ups, summaries, and coordination.",
    focus:
      "scheduling, meeting prep and notes, follow-up tracking, and cross-team coordination.",
    kpis: [
      { name: "Tasks coordinated", unit: "", target: 40, seed: [10, 35] },
      { name: "Follow-ups closed", unit: "", target: 25, seed: [5, 22] },
      { name: "Meetings prepped", unit: "", target: 15, seed: [2, 14] },
    ],
  },
  {
    key: "assistant2",
    name: "Nova",
    title: "Operations Assistant",
    department: "Operations",
    emoji: "📋",
    color: "#ca8a04",
    reportsTo: "ceo",
    description:
      "Supports the wider team with research, data entry, and operational tasks.",
    focus:
      "research, document drafting, data gathering, and clearing operational backlog for the team.",
    kpis: [
      { name: "Research briefs", unit: "", target: 20, seed: [3, 18] },
      { name: "Docs drafted", unit: "", target: 15, seed: [2, 13] },
      { name: "Backlog cleared", unit: "", target: 30, seed: [5, 28] },
    ],
  },
];

export function getAgentDef(key: string): AgentDef | undefined {
  return AGENT_CATALOG.find((a) => a.key === key);
}
