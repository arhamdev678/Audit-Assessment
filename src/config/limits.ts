// Tunable numbers in one place. Changing a limit should never require touching logic.

export type RateLimitRule = { limit: number; windowSeconds: number };

/** Per-requester limits. Keys are HMAC-hashed before storage (no raw IPs or emails). */
/**
 * TEMPORARY (demo recording): public limits raised so the walkthrough is not blocked.
 * Restore afterwards: audit 5, aiRetry 10, lead 5, report 30 per hour.
 */
const DEMO_LIMIT = 1_000;

export const RATE_LIMITS = {
  /** PageSpeed + AI cost quota: keep audits per IP low. */
  audit: { limit: DEMO_LIMIT, windowSeconds: 60 * 60 },
  /** Retrying the AI step for an audit. */
  aiRetry: { limit: DEMO_LIMIT, windowSeconds: 60 * 60 },
  /** Public follow-up requests. */
  lead: { limit: DEMO_LIMIT, windowSeconds: 60 * 60 },
  /** PDF downloads (CPU-bound rendering). */
  report: { limit: DEMO_LIMIT, windowSeconds: 60 * 60 },
  /** Login attempts per IP + email. */
  login: { limit: 10, windowSeconds: 15 * 60 },
} as const satisfies Record<string, RateLimitRule>;

/** Account lockout after repeated wrong passwords (stored on User). */
export const LOGIN_LOCKOUT = { maxFailedAttempts: 5, lockMinutes: 15 } as const;

export const SESSION = {
  cookieName: "nexora_session",
  maxAgeSeconds: 8 * 60 * 60,
} as const;

export const PAGESPEED = {
  endpoint: "https://www.googleapis.com/pagespeedonline/v5/runPagespeed",
  /** Lighthouse can take 20–60 s per run. */
  timeoutMs: 90_000,
  maxAttempts: 2,
  categories: ["PERFORMANCE", "ACCESSIBILITY", "BEST_PRACTICES", "SEO"],
} as const;

export const AI = {
  timeoutMs: 45_000,
  /** Extra attempts for network errors, timeouts and 5xx only. A quota error (429) is never retried. */
  maxRetries: 1,
  /** After a quota error, skip calling the model for this long (unless Google sends its own delay). */
  quotaCooldownSeconds: 60,
  /** Thinking tokens count against this limit on current models, so leave headroom. */
  maxOutputTokens: 8_000,
  /** Cap findings sent to the model to keep prompts small and grounded. */
  maxFindingsInPrompt: 40,
} as const;

export const PAGINATION = { defaultPageSize: 20, maxPageSize: 100 } as const;
