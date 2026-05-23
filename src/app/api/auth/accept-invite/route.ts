import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import type { UserRole } from "@/lib/constants";

export const dynamic = "force-dynamic";

const schema = z.object({
  token: z.string().min(10),
  name: z.string().min(2).max(80),
  password: z.string().min(8).max(200),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { token, name, password } = parsed.data;

  const invite = await prisma.invitation.findUnique({ where: { token } });
  if (!invite || invite.status !== "PENDING" || invite.expiresAt < new Date()) {
    return NextResponse.json({ error: "This invitation is invalid or has expired." }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email: invite.email } });
  if (existing) return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });

  const user = await prisma.$transaction(async (tx) => {
    const u = await tx.user.create({
      data: {
        email: invite.email,
        name,
        role: invite.role,
        companyId: invite.companyId,
        passwordHash: await hashPassword(password),
      },
    });
    await tx.invitation.update({ where: { id: invite.id }, data: { status: "ACCEPTED" } });
    await tx.activity.create({
      data: { companyId: invite.companyId, type: "INFO", message: `${name} joined the workspace as ${invite.role.toLowerCase()}.` },
    });
    return u;
  });

  await createSession({
    userId: user.id,
    companyId: user.companyId,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
  });

  return NextResponse.json({ ok: true });
}
