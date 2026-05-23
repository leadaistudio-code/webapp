import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isManager(session.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const invite = await prisma.invitation.findFirst({ where: { id, companyId: session.companyId } });
  if (!invite) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.invitation.update({ where: { id }, data: { status: "REVOKED" } });
  return NextResponse.json({ ok: true });
}
