import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";
import { Role } from "@/generated/prisma/enums";
import { SESSION } from "@/config/limits";

// Pure JWT helpers (no cookies, no env) so the proxy and the unit tests can use them directly.

const ALGORITHM = "HS256";

/** Only what authorisation needs. Name and email stay in the database, not in the cookie. */
export type SessionClaims = { userId: string; role: Role };

const claimsSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(Role),
});

export function toSecretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

/** Signs an HS256 JWT that expires after SESSION.maxAgeSeconds. */
export async function signSessionToken(
  claims: SessionClaims,
  key: Uint8Array,
  now: Date = new Date(),
): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({ role: claims.role })
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(claims.userId)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION.maxAgeSeconds)
    .sign(key);
}

/** Returns the claims of a valid token, or null when it is tampered, expired or malformed. */
export async function verifySessionToken(
  token: string,
  key: Uint8Array,
  now: Date = new Date(),
): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: [ALGORITHM],
      currentDate: now,
    });
    const parsed = claimsSchema.safeParse(payload);
    return parsed.success ? { userId: parsed.data.sub, role: parsed.data.role } : null;
  } catch {
    // Any verification failure means "not signed in"; the reason is not useful to the caller.
    return null;
  }
}
