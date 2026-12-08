import "server-only";
import { redirect, unstable_rethrow } from "next/navigation";
import { cache } from "react";
import type { LoginInput } from "@/features/auth/auth.schema";
import { AUTH_PATHS, type Role, type Session } from "@/features/auth/auth.types";
import {
  findActiveUserById,
  findActiveUsers,
  findUserForLogin,
  findUserProfile,
  saveFailedLogin,
  saveSuccessfulLogin,
} from "@/features/auth/server/auth.repository";
import { assertRole } from "@/features/auth/server/authorization";
import { getLockRemainingSeconds, nextLockoutState } from "@/features/auth/server/lockout";
import { DUMMY_PASSWORD_HASH, verifyPassword } from "@/features/auth/server/password";
import {
  deleteSessionCookie,
  readSessionClaims,
  setSessionCookie,
} from "@/features/auth/server/session";
import type { TeamMember } from "@/features/leads/leads.types";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

/** One message for unknown email, wrong password and inactive account (no account enumeration). */
const INVALID_CREDENTIALS_MESSAGE = "Email or password is incorrect.";

function invalidCredentials(): AppError {
  return new AppError("UNAUTHORIZED", INVALID_CREDENTIALS_MESSAGE);
}

/**
 * Verifies credentials (bcrypt), applies lockout, sets the httpOnly session cookie.
 * Same error for unknown email and wrong password.
 * @throws AppError UNAUTHORIZED | RATE_LIMITED | VALIDATION_ERROR
 */
export async function login(input: LoginInput): Promise<Session> {
  const email = input.email.trim().toLowerCase();
  const now = new Date();
  const user = await findUserForLogin(email);

  if (!user) {
    // Same bcrypt work as a real account, so response time does not reveal unknown emails.
    await verifyPassword(input.password, DUMMY_PASSWORD_HASH);
    throw invalidCredentials();
  }

  const lockSeconds = getLockRemainingSeconds(user.lockedUntil, now);
  if (lockSeconds > 0) {
    throw new AppError(
      "RATE_LIMITED",
      "Too many failed attempts. Please wait a few minutes and try again.",
      { retryAfterSeconds: lockSeconds },
    );
  }

  const isPasswordValid = await verifyPassword(input.password, user.passwordHash);
  if (!user.isActive) throw invalidCredentials();

  if (!isPasswordValid) {
    const state = nextLockoutState(user.failedLoginAttempts, now);
    await saveFailedLogin(user.id, state);
    if (state.lockedUntil) logger.warn("auth.account_locked", { userId: user.id });
    throw invalidCredentials();
  }

  await saveSuccessfulLogin(user.id, now);
  await setSessionCookie({ userId: user.id, role: user.role });
  logger.info("auth.login_succeeded", { userId: user.id });
  return { userId: user.id, role: user.role, name: user.name, email: user.email };
}

/** Deletes the session cookie. */
export async function logout(): Promise<void> {
  await deleteSessionCookie();
}

/**
 * Reads and verifies the session cookie. null when missing, invalid, expired or user inactive.
 * The user is re-loaded from the database so deactivation and role changes apply at once;
 * `cache()` keeps that to one query per request.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  try {
    const claims = await readSessionClaims();
    if (!claims) return null;

    const user = await findUserProfile(claims.userId);
    if (!user || !user.isActive) return null;

    return { userId: user.id, role: user.role, name: user.name, email: user.email };
  } catch (error) {
    // Let Next.js control-flow signals (e.g. "prerender complete" for cookies()) pass through;
    // swallowing them would break dynamic rendering of admin pages.
    unstable_rethrow(error);
    logger.warn("auth.session_lookup_failed", { error });
    return null;
  }
});

/**
 * For API route handlers: first line of every admin handler.
 * @throws AppError UNAUTHORIZED (no session) | FORBIDDEN (wrong role)
 */
export async function requireRole(roles: readonly Role[]): Promise<Session> {
  return assertRole(await getSession(), roles);
}

/** For admin pages/layouts: returns the session or redirects to /admin/login. */
export async function requirePageSession(): Promise<Session> {
  const session = await getSession();
  // `expiredLogin` tells the proxy to clear a cookie that is signed but no longer valid.
  if (!session) redirect(AUTH_PATHS.expiredLogin);
  return session;
}

/** Active team members, for the "Assign to" dropdown. */
export async function listTeamMembers(): Promise<TeamMember[]> {
  return findActiveUsers();
}

/** An active team member by id, or null. Used to validate lead assignment. */
export async function findActiveTeamMember(userId: string): Promise<TeamMember | null> {
  return findActiveUserById(userId);
}
