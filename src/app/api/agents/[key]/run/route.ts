import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";
import { runAgent } from "@/lib/agents/engine";

export async function POST(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isManager(session.role)) return NextResponse.json({ error: "Members can't run agents." }, { status: 403 });

  const { key } = await params;
  try {
    const { proposals, source } = await runAgent(session.companyId, key);
    return NextResponse.json({ ok: true, count: proposals.length, source });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to run agent" }, { status: 500 });
  }
}
