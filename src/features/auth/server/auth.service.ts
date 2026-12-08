import "server-only";
import type { LoginInput } from "@/features/auth/auth.schema";
import type { Role, Session } from "@/features/auth/auth.types";
import type { TeamMember } from "@/features/leads/leads.types";

// CONTRACT STUB — owned by the admin-backend agent. Keep these exact signatures.

/**
 * Verifies credentials (bcrypt), applies lockout, sets the httpOnly session cookie.
 * Same error for unknown email and wrong password.
 * @throws AppError UNAUTHORIZED | RATE_LIMITED | VALIDATION_ERROR
 */
export async function login(input: LoginInput): Promise<Session> {
  void input;
  throw new Error("Not implemented: login");
}

/** Deletes the session cookie. */
export async function logout(): Promise<void> {
  throw new Error("Not implemented: logout");
}

/** Reads and verifies the session cookie. null when missing, invalid, expired or user inactive. */
export async function getSession(): Promise<Session | null> {
  throw new Error("Not implemented: getSession");
}

/**
 * For API route handlers: first line of every admin handler.
 * @throws AppError UNAUTHORIZED (no session) | FORBIDDEN (wrong role)
 */
export async function requireRole(roles: readonly Role[]): Promise<Session> {
  void roles;
  throw new Error("Not implemented: requireRole");
}

/** For admin pages/layouts: returns the session or redirects to /admin/login. */
export async function requirePageSession(): Promise<Session> {
  throw new Error("Not implemented: requirePageSession");
}

/** Active team members, for the "Assign to" dropdown. */
export async function listTeamMembers(): Promise<TeamMember[]> {
  throw new Error("Not implemented: listTeamMembers");
}
