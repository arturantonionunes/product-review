import "server-only";
import { sealData, unsealData } from "iron-session";
import { cookies } from "next/headers";
import { connection } from "next/server";

export type SessionData = {
  accountId?: string;
};

export const SESSION_COOKIE = "session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  }
  return secret;
}

// Reads and verifies the encrypted session cookie. A missing, tampered or
// expired cookie is treated as "no session" instead of throwing.
export async function getSession(): Promise<SessionData> {
  const sealed = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!sealed) {
    return {};
  }
  // Outside the try: a missing secret is a deploy error, not "signed out".
  const password = getSecret();
  // unsealData reads Date.now() for the TTL check, which Next forbids while
  // prerendering; connection() makes the read wait for the actual request.
  await connection();
  try {
    const data = await unsealData<SessionData>(sealed, {
      password,
      ttl: SESSION_TTL_SECONDS,
    });
    return typeof data.accountId === "string"
      ? { accountId: data.accountId }
      : {};
  } catch {
    return {};
  }
}

// Only callable from Route Handlers and Server Functions: cookies cannot be
// set while a Server Component renders.
export async function createSession(accountId: string): Promise<void> {
  const sealed = await sealData({ accountId } satisfies SessionData, {
    password: getSecret(),
    ttl: SESSION_TTL_SECONDS,
  });
  (await cookies()).set(SESSION_COOKIE, sealed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function deleteSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
