import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";
import { executeTask } from "@/lib/agents/engine";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isManager(session.role)) return NextResponse.json({ error: "Members can't run agent work." }, { status: 403 });

  const { id } = await params;
  try {
    const { deliverable, source } = await executeTask(session.companyId, id);
    return NextResponse.json({ ok: true, deliverableId: deliverable.id, kind: deliverable.kind, source });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to execute task" }, { status: 500 });
  }
}
