import "server-only";
import { prisma } from "../prisma";

// Gmail draft integration via OAuth 2.0 (authorization code flow).
// Uses plain fetch — no googleapis dependency.

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const GMAIL_DRAFTS_URL = "https://gmail.googleapis.com/gmail/v1/users/me/drafts";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/gmail.compose", // create drafts (never sends on its own)
  "https://www.googleapis.com/auth/userinfo.email",
  "openid",
].join(" ");

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

function creds() {
  const id = process.env.GOOGLE_CLIENT_ID?.trim();
  const secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!id || !secret) throw new Error("Google OAuth is not configured");
  return { id, secret };
}

/** The OAuth redirect URI — derived from the request origin so it matches what you register. */
export function redirectUri(origin: string): string {
  return `${origin}/api/integrations/google/callback`;
}

export function buildAuthUrl(origin: string, state: string): string {
  const { id } = creds();
  const params = new URLSearchParams({
    client_id: id,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: GOOGLE_SCOPES,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
};

export async function exchangeCode(origin: string, code: string): Promise<TokenResponse> {
  const { id, secret } = creds();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: id,
      client_secret: secret,
      redirect_uri: redirectUri(origin),
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${await res.text()}`);
  return res.json();
}

async function refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
  const { id, secret } = creds();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: id,
      client_secret: secret,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Token refresh failed: ${await res.text()}`);
  return res.json();
}

export async function fetchAccountEmail(accessToken: string): Promise<string | null> {
  const res = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) return null;
  const data = (await res.json()) as { email?: string };
  return data.email ?? null;
}

/** Persist (or update) the company's Google connection. */
export async function saveGoogleConnection(companyId: string, token: TokenResponse, accountEmail: string | null) {
  const expiresAt = new Date(Date.now() + (token.expires_in ?? 3600) * 1000);
  await prisma.integration.upsert({
    where: { companyId_provider: { companyId, provider: "google" } },
    update: {
      accessToken: token.access_token,
      ...(token.refresh_token ? { refreshToken: token.refresh_token } : {}),
      scope: token.scope,
      expiresAt,
      accountEmail,
    },
    create: {
      companyId,
      provider: "google",
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      scope: token.scope,
      expiresAt,
      accountEmail,
    },
  });
}

export async function getGoogleIntegration(companyId: string) {
  return prisma.integration.findUnique({
    where: { companyId_provider: { companyId, provider: "google" } },
  });
}

export async function disconnectGoogle(companyId: string) {
  await prisma.integration
    .delete({ where: { companyId_provider: { companyId, provider: "google" } } })
    .catch(() => {});
}

/** Return a valid access token, refreshing if it's expired/near-expiry. */
async function getValidAccessToken(companyId: string): Promise<string> {
  const integ = await getGoogleIntegration(companyId);
  if (!integ) throw new Error("Gmail is not connected");

  const stillValid = integ.expiresAt && integ.expiresAt.getTime() - Date.now() > 60_000;
  if (stillValid) return integ.accessToken;

  if (!integ.refreshToken) throw new Error("No refresh token — reconnect Gmail");
  const refreshed = await refreshAccessToken(integ.refreshToken);
  await prisma.integration.update({
    where: { id: integ.id },
    data: {
      accessToken: refreshed.access_token,
      expiresAt: new Date(Date.now() + (refreshed.expires_in ?? 3600) * 1000),
      ...(refreshed.refresh_token ? { refreshToken: refreshed.refresh_token } : {}),
    },
  });
  return refreshed.access_token;
}

function base64Url(input: string): string {
  return Buffer.from(input, "utf-8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function encodeSubject(subject: string): string {
  // RFC 2047 encode so non-ASCII subjects survive.
  return `=?UTF-8?B?${Buffer.from(subject, "utf-8").toString("base64")}?=`;
}

/** Create a Gmail draft in the connected account. Returns the draft id. */
export async function createGmailDraft(
  companyId: string,
  { to, subject, body }: { to?: string; subject: string; body: string },
): Promise<{ draftId: string }> {
  const accessToken = await getValidAccessToken(companyId);

  const headers = [
    to ? `To: ${to}` : null,
    `Subject: ${encodeSubject(subject)}`,
    "Content-Type: text/plain; charset=UTF-8",
    "MIME-Version: 1.0",
  ]
    .filter(Boolean)
    .join("\r\n");
  const raw = base64Url(`${headers}\r\n\r\n${body}`);

  const res = await fetch(GMAIL_DRAFTS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message: { raw } }),
  });
  if (!res.ok) throw new Error(`Gmail draft failed: ${await res.text()}`);
  const data = (await res.json()) as { id: string };
  return { draftId: data.id };
}
