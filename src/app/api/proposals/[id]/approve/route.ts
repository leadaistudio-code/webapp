import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";
import { approveProposal, approveAndExecuteProposal } from "@/lib/agents/engine";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isManager(session.role)) return NextResponse.json({ error: "Members can't approve proposals." }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  try {
    if (body?.execute) {
      const r = await approveAndExecuteProposal(session.companyId, id, session.userId, body?.note);
      return NextResponse.json({ ok: true, ...r, executed: true });
    }
    const result = await approveProposal(session.companyId, id, session.userId, body?.note);
    return NextResponse.json({ ok: true, taskId: result.task.id });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
