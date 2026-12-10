import "server-only";
import { cookies } from "next/headers";
import { SESSION } from "@/config/limits";
import {
  signSessionToken,
  toSecretKey,
  verifySessionToken,
  type SessionClaims,
} from "@/features/auth/server/session-token";
import { env } from "@/lib/env";

const sessionKey = toSecretKey(env.SESSION_SECRET);

/** Cookie flags: HttpOnly, Secure in production, SameSite=Lax. */
function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION.maxAgeSeconds,
  };
}

/** Only for route handlers / server functions (cookies cannot be set while rendering). */
export async function setSessionCookie(claims: SessionClaims): Promise<void> {
  const token = await signSessionToken(claims, sessionKey);
  const store = await cookies();
  store.set(SESSION.cookieName, token, cookieOptions());
}

export async function deleteSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete({ name: SESSION.cookieName, path: "/" });
}

/** Verified claims from the request cookie, or null. Does not touch the database. */
export async function readSessionClaims(): Promise<SessionClaims | null> {
  const store = await cookies();
  const token = store.get(SESSION.cookieName)?.value;
  if (!token) return null;
  return verifySessionToken(token, sessionKey);
}

/** For the proxy, which reads the cookie from the request instead of `cookies()`. */
export function verifySessionCookieValue(token: string): Promise<SessionClaims | null> {
  return verifySessionToken(token, sessionKey);
}
