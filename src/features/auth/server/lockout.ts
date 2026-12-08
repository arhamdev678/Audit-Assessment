import "server-only";
import { LOGIN_LOCKOUT } from "@/config/limits";

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;

/** Seconds until the account unlocks, or 0 when it is not locked (or the lock has expired). */
export function getLockRemainingSeconds(lockedUntil: Date | null, now: Date): number {
  if (!lockedUntil) return 0;
  const remainingMs = lockedUntil.getTime() - now.getTime();
  return remainingMs > 0 ? Math.ceil(remainingMs / MS_PER_SECOND) : 0;
}

export type LockoutState = { failedLoginAttempts: number; lockedUntil: Date | null };

/**
 * State to store after one more wrong password. Reaching the limit locks the account for
 * LOGIN_LOCKOUT.lockMinutes and resets the counter, so a fresh window starts after the lock.
 */
export function nextLockoutState(failedAttemptsSoFar: number, now: Date): LockoutState {
  const attempts = failedAttemptsSoFar + 1;
  if (attempts < LOGIN_LOCKOUT.maxFailedAttempts) {
    return { failedLoginAttempts: attempts, lockedUntil: null };
  }
  return {
    failedLoginAttempts: 0,
    lockedUntil: new Date(now.getTime() + LOGIN_LOCKOUT.lockMinutes * MS_PER_MINUTE),
  };
}
