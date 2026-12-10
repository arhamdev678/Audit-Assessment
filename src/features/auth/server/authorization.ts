import "server-only";
import type { Role, Session } from "@/features/auth/auth.types";
import { AppError } from "@/lib/errors";

/**
 * Pure role check behind `requireRole`.
 * @throws AppError UNAUTHORIZED (no session) | FORBIDDEN (role not allowed)
 */
export function assertRole(session: Session | null, roles: readonly Role[]): Session {
  if (!session) throw new AppError("UNAUTHORIZED");
  if (!roles.includes(session.role)) throw new AppError("FORBIDDEN");
  return session;
}

/** ADMIN and MEMBER share the daily work; only ADMIN assigns leads. */
export function canAssignLeads(role: Role): boolean {
  return role === "ADMIN";
}
