import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";
import { rejectProposal } from "@/lib/agents/engine";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isManager(session.role)) return NextResponse.json({ error: "Members can't decide proposals." }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  try {
    await rejectProposal(session.companyId, id, session.userId, body?.note);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
