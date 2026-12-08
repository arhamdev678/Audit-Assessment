import { describe, expect, it } from "vitest";
import { LOGIN_LOCKOUT } from "@/config/limits";
import { getLockRemainingSeconds, nextLockoutState } from "@/features/auth/server/lockout";

const NOW = new Date("2026-12-09T12:00:00Z");

describe("nextLockoutState", () => {
  it("counts a wrong password without locking below the limit", () => {
    const state = nextLockoutState(0, NOW);

    expect(state).toEqual({ failedLoginAttempts: 1, lockedUntil: null });
  });

  it("locks the account for the configured minutes on the last allowed failure", () => {
    const state = nextLockoutState(LOGIN_LOCKOUT.maxFailedAttempts - 1, NOW);

    expect(state.failedLoginAttempts).toBe(0);
    expect(state.lockedUntil?.getTime()).toBe(
      NOW.getTime() + LOGIN_LOCKOUT.lockMinutes * 60 * 1000,
    );
  });
});

describe("getLockRemainingSeconds", () => {
  it("is 0 for an account that was never locked", () => {
    expect(getLockRemainingSeconds(null, NOW)).toBe(0);
  });

  it("returns the whole seconds left while the lock is active", () => {
    const lockedUntil = new Date(NOW.getTime() + 90_500);

    expect(getLockRemainingSeconds(lockedUntil, NOW)).toBe(91);
  });

  it("is 0 once the lock has expired", () => {
    const lockedUntil = new Date(NOW.getTime() - 1);

    expect(getLockRemainingSeconds(lockedUntil, NOW)).toBe(0);
  });
});
