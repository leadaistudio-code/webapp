import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";
import { runOrchestration } from "@/lib/agents/engine";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isManager(session.role)) return NextResponse.json({ error: "Members can't orchestrate the team." }, { status: 403 });
  try {
    const { count, source } = await runOrchestration(session.companyId);
    return NextResponse.json({ ok: true, count, source });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Orchestration failed" }, { status: 500 });
  }
}
