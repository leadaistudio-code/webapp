import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { disconnectGoogle } from "@/lib/integrations/google";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await disconnectGoogle(session.companyId);
  return NextResponse.json({ ok: true });
}
