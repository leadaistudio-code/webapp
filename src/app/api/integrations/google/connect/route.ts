import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { getSession } from "@/lib/auth";
import { buildAuthUrl, googleConfigured } from "@/lib/integrations/google";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", req.nextUrl.origin));
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL("/integrations?google=unconfigured", req.nextUrl.origin));
  }

  const state = randomBytes(16).toString("hex");
  const store = await cookies();
  store.set("g_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return NextResponse.redirect(buildAuthUrl(req.nextUrl.origin, state));
}
