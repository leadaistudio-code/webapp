import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { exchangeCode, fetchAccountEmail, saveGoogleConnection } from "@/lib/integrations/google";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", origin));

  const url = req.nextUrl;
  const error = url.searchParams.get("error");
  if (error) return NextResponse.redirect(new URL(`/integrations?google=denied`, origin));

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const store = await cookies();
  const expectedState = store.get("g_oauth_state")?.value;
  store.delete("g_oauth_state");

  if (!code || !state || state !== expectedState) {
    return NextResponse.redirect(new URL("/integrations?google=error", origin));
  }

  try {
    const token = await exchangeCode(origin, code);
    const email = await fetchAccountEmail(token.access_token);
    await saveGoogleConnection(session.companyId, token, email);
    return NextResponse.redirect(new URL("/integrations?google=connected", origin));
  } catch (e) {
    console.error("google callback failed", e);
    return NextResponse.redirect(new URL("/integrations?google=error", origin));
  }
}
