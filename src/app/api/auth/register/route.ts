import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import { provisionCompany } from "@/lib/provision";

const schema = z.object({
  companyName: z.string().min(2).max(100),
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(200),
  industry: z.string().max(120).optional(),
  size: z.string().max(40).optional(),
  description: z.string().max(2000).optional(),
  goals: z.string().max(2000).optional(),
});

export async function POST(req: Request) {
  // Private deployment: public sign-up is off unless explicitly enabled.
  // Existing users still log in, and team invites (accept-invite) still work.
  if (process.env.ALLOW_REGISTRATION !== "true") {
    return NextResponse.json({ error: "Public registration is disabled." }, { status: 403 });
  }

  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }
  const { companyName, name, email, password, industry, size, description, goals } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) {
    return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
  }

  const company = await prisma.company.create({
    data: { name: companyName, industry, size, description, goals },
  });
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      name,
      role: "OWNER",
      companyId: company.id,
      passwordHash: await hashPassword(password),
    },
  });

  await provisionCompany(company.id);

  await createSession({
    userId: user.id,
    companyId: company.id,
    email: user.email,
    name: user.name,
    role: "OWNER",
  });

  return NextResponse.json({ ok: true });
}
