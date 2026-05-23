import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, createSession } from "@/lib/auth";
import type { UserRole } from "@/lib/constants";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
});

/** Update the current user's name/email. Re-issues the session cookie. */
export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const email = parsed.data.email.toLowerCase();

  if (email !== session.email) {
    const taken = await prisma.user.findUnique({ where: { email } });
    if (taken) return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
  }

  const user = await prisma.user.update({
    where: { id: session.userId },
    data: { name: parsed.data.name, email },
  });

  // Session embeds name/email, so refresh it.
  await createSession({
    userId: user.id,
    companyId: user.companyId,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
  });

  return NextResponse.json({ ok: true });
}
