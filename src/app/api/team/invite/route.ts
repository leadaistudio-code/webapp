import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/constants";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email(),
  role: z.enum(["ADMIN", "MEMBER"]).default("MEMBER"),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isManager(session.role)) return NextResponse.json({ error: "Only owners/admins can invite." }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  const email = parsed.data.email.toLowerCase();

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) return NextResponse.json({ error: "That email already has an account." }, { status: 409 });

  // Refresh any prior pending invite for this email in this company.
  await prisma.invitation.deleteMany({ where: { companyId: session.companyId, email, status: "PENDING" } });

  const token = randomBytes(24).toString("hex");
  await prisma.invitation.create({
    data: {
      companyId: session.companyId,
      email,
      role: parsed.data.role,
      token,
      invitedById: session.userId,
      status: "PENDING",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  const link = `${new URL(req.url).origin}/invite/${token}`;
  return NextResponse.json({ ok: true, link });
}
