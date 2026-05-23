import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";
import { runDailyStandup } from "@/lib/agents/engine";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isManager(session.role)) return NextResponse.json({ error: "Members can't run the standup." }, { status: 403 });

  const results = await runDailyStandup(session.companyId);
  const count = results.reduce((n, r) => n + r.count, 0);
  return NextResponse.json({ ok: true, count, results });
}
