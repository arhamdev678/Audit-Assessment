import "server-only";
import { createHmac } from "node:crypto";
import { RATE_LIMITS } from "@/config/limits";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

export type RateLimitName = keyof typeof RATE_LIMITS;

type RateLimitResult = { allowed: boolean; remaining: number; retryAfterSeconds: number };

/** HMAC so we can count per IP/email without ever storing the raw value. */
export function hashIdentifier(value: string): string {
  return createHmac("sha256", env.SESSION_SECRET).update(value).digest("hex");
}

/** Best-effort client IP. On Vercel the first x-forwarded-for entry is the real client. */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Fixed-window counter stored in Postgres with one atomic upsert, so it works across
 * serverless instances. If the database is down we fail OPEN (allow) and log a warning:
 * rate limiting must never take the whole product offline.
 */
export async function consumeRateLimit(
  name: RateLimitName,
  identifier: string,
): Promise<RateLimitResult> {
  const { limit, windowSeconds } = RATE_LIMITS[name];
  const key = `${name}:${hashIdentifier(identifier)}`;

  try {
    const rows = await prisma.$queryRaw<{ count: number; windowStart: Date }[]>`
      INSERT INTO "rate_limits" ("key", "count", "windowStart", "createdAt", "updatedAt")
      VALUES (${key}, 1, NOW(), NOW(), NOW())
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "rate_limits"."windowStart" <= NOW() - (${windowSeconds}::int * INTERVAL '1 second') THEN 1
          ELSE "rate_limits"."count" + 1 END,
        "windowStart" = CASE
          WHEN "rate_limits"."windowStart" <= NOW() - (${windowSeconds}::int * INTERVAL '1 second') THEN NOW()
          ELSE "rate_limits"."windowStart" END,
        "updatedAt" = NOW()
      RETURNING "count", "windowStart"`;

    const row = rows[0];
    if (!row) return { allowed: true, remaining: limit, retryAfterSeconds: 0 };

    const count = Number(row.count);
    const resetAt = new Date(row.windowStart).getTime() + windowSeconds * 1000;
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)),
    };
  } catch (error) {
    logger.warn("rate_limit.store_failed", { name, error });
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  }
}

/** Throws RATE_LIMITED (429 + Retry-After) when over the limit. Call in the route before the service. */
export async function enforceRateLimit(name: RateLimitName, identifier: string): Promise<void> {
  const result = await consumeRateLimit(name, identifier);
  if (!result.allowed) {
    throw new AppError("RATE_LIMITED", undefined, { retryAfterSeconds: result.retryAfterSeconds });
  }
}
