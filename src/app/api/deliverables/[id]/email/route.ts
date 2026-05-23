import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createGmailDraft } from "@/lib/integrations/google";

export const dynamic = "force-dynamic";

const schema = z.object({ to: z.string().email().optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  const to = body.success ? body.data.to : undefined;

  const deliverable = await prisma.deliverable.findFirst({
    where: { id, companyId: session.companyId },
    include: { agent: true },
  });
  if (!deliverable) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const { draftId } = await createGmailDraft(session.companyId, {
      to,
      subject: deliverable.title,
      body: deliverable.content,
    });
    await prisma.activity.create({
      data: {
        companyId: session.companyId,
        agentId: deliverable.agentId,
        type: "TASK",
        message: `${deliverable.agent.name} created a Gmail draft for "${deliverable.title}".`,
      },
    });
    // Link straight to the draft in the Gmail UI.
    const url = `https://mail.google.com/mail/u/0/#drafts`;
    return NextResponse.json({ ok: true, draftId, url });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
