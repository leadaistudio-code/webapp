import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(1).max(60).optional(),
  title: z.string().min(1).max(80).optional(),
});

/** Rename / retitle an agent (scoped to the caller's company). */
export async function PATCH(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { key } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || (!parsed.data.name && !parsed.data.title)) {
    return NextResponse.json({ error: "Provide a name and/or title" }, { status: 400 });
  }

  const agent = await prisma.agent.findUnique({
    where: { companyId_key: { companyId: session.companyId, key } },
  });
  if (!agent) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await prisma.agent.update({
    where: { id: agent.id },
    data: { name: parsed.data.name ?? undefined, title: parsed.data.title ?? undefined },
  });
  return NextResponse.json({ ok: true, agent: { key: updated.key, name: updated.name, title: updated.title } });
}
