import "server-only";
import type { LockoutState } from "@/features/auth/server/lockout";
import { prisma } from "@/lib/db";

/** Fields needed to check a login. The only query that reads passwordHash. */
export function findUserForLogin(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      passwordHash: true,
      failedLoginAttempts: true,
      lockedUntil: true,
    },
  });
}

/** Public profile of a user (never the password hash). */
export function findUserProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
}

export async function saveFailedLogin(userId: string, state: LockoutState): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: state });
}

export async function saveSuccessfulLogin(userId: string, now: Date): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: now },
  });
}

const TEAM_MEMBER_SELECT = { id: true, name: true, role: true } as const;

export function findActiveUsers() {
  return prisma.user.findMany({
    where: { isActive: true },
    select: TEAM_MEMBER_SELECT,
    orderBy: { name: "asc" },
  });
}

export function findActiveUserById(userId: string) {
  return prisma.user.findFirst({
    where: { id: userId, isActive: true },
    select: TEAM_MEMBER_SELECT,
  });
}
