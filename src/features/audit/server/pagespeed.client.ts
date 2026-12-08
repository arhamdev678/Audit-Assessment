import "server-only";
import { z } from "zod";
import { PAGESPEED } from "@/config/limits";
import { env } from "@/lib/env";
import { AppError, type ErrorCode } from "@/lib/errors";
import { logger } from "@/lib/logger";
import type { SafePublicUrl } from "@/lib/security/url-guard";

/** PageSpeed Insights "strategy" values. */
export type PageSpeedStrategy = "mobile" | "desktop";

/** Backoff between attempts: 1 s, 2 s, … (only network errors, 5xx and timeouts are retried). */
const RETRY_BASE_DELAY_MS = 1_000;
/** Upstream text kept in logs is capped so a huge HTML error page never floods them. */
const MAX_LOGGED_DETAIL_LENGTH = 300;

/** Google API error reasons that mean "out of quota / rate limited". */
const QUOTA_PATTERN =
  /rateLimitExceeded|userRateLimitExceeded|quotaExceeded|dailyLimitExceeded|RESOURCE_EXHAUSTED|RATE_LIMIT_EXCEEDED|Quota exceeded/i;

/** Lighthouse/PageSpeed messages that mean the page itself could not be loaded. */
const UNREACHABLE_PATTERN =
  /FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|DNS_FAILURE|NO_FCP|NOT_HTML|INSECURE_DOCUMENT_REQUEST|CHROME_INTERSTITIAL_ERROR|PAGE_HUNG|Unable to process request|net::ERR_/i;

const googleErrorBodySchema = z.object({
  error: z.object({
    code: z.number().optional(),
    message: z.string().default(""),
    status: z.string().optional(),
    errors: z.array(z.object({ reason: z.string().optional() })).default([]),
    details: z.array(z.object({ reason: z.string().optional() })).default([]),
  }),
});

const runtimeErrorSchema = z.object({
  lighthouseResult: z.object({
    runtimeError: z.object({ code: z.string(), message: z.string().default("") }),
  }),
});

/** Lighthouse reports "no error" with this code on successful runs. */
const NO_RUNTIME_ERROR = "NO_ERROR";

type AttemptResult =
  { ok: true; body: unknown } | { ok: false; error: AppError; isRetryable: boolean };

function truncate(text: string): string {
  return text.length > MAX_LOGGED_DETAIL_LENGTH
    ? `${text.slice(0, MAX_LOGGED_DETAIL_LENGTH)}…`
    : text;
}

/** Flattens a Google API error body into one searchable string (message + reasons). */
function describeErrorBody(body: unknown): string {
  const parsed = googleErrorBodySchema.safeParse(body);
  if (!parsed.success) return typeof body === "string" ? body : "";
  const { message, status, errors, details } = parsed.data.error;
  const reasons = [...errors, ...details].map((item) => item.reason ?? "");
  return [message, status ?? "", ...reasons].join(" ");
}

/**
 * Maps a non-2xx PageSpeed response to a catalog code. Pure, exported for tests.
 * 429 / quota reasons → PAGESPEED_QUOTA; "page could not be loaded" → SITE_UNREACHABLE;
 * anything else → PAGESPEED_FAILED.
 */
export function classifyHttpFailure(status: number, body: unknown): ErrorCode {
  const detail = describeErrorBody(body);
  if (status === 429 || QUOTA_PATTERN.test(detail)) return "PAGESPEED_QUOTA";
  if (UNREACHABLE_PATTERN.test(detail)) return "SITE_UNREACHABLE";
  return "PAGESPEED_FAILED";
}

/** A 200 response can still carry a Lighthouse runtimeError (e.g. NO_FCP): the page did not load. */
function findRuntimeError(body: unknown): { code: string; message: string } | null {
  const parsed = runtimeErrorSchema.safeParse(body);
  if (!parsed.success || parsed.data.lighthouseResult.runtimeError.code === NO_RUNTIME_ERROR) {
    return null;
  }
  return parsed.data.lighthouseResult.runtimeError;
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
}

function buildRequestUrl(url: SafePublicUrl, strategy: PageSpeedStrategy): string {
  const params = new URLSearchParams({ url, strategy });
  for (const category of PAGESPEED.categories) params.append("category", category);
  if (env.PAGESPEED_API_KEY) params.set("key", env.PAGESPEED_API_KEY);
  return `${PAGESPEED.endpoint}?${params.toString()}`;
}

async function readJson(res: Response): Promise<unknown> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function attemptOnce(
  requestUrl: string,
  strategy: PageSpeedStrategy,
): Promise<AttemptResult> {
  let res: Response;
  try {
    res = await fetch(requestUrl, {
      signal: AbortSignal.timeout(PAGESPEED.timeoutMs),
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  } catch (error) {
    const code = isTimeoutError(error) ? "PAGESPEED_TIMEOUT" : "PAGESPEED_FAILED";
    // The request URL may contain the API key, so only the error name/message is kept.
    const cause = {
      strategy,
      reason: "network",
      error: error instanceof Error ? error.name : "unknown",
    };
    return { ok: false, error: new AppError(code, undefined, { cause }), isRetryable: true };
  }

  const body = await readJson(res).catch(() => null);

  if (!res.ok) {
    const code = classifyHttpFailure(res.status, body);
    const cause = { strategy, status: res.status, detail: truncate(describeErrorBody(body)) };
    // Only server-side failures of PageSpeed itself are worth another try; 4xx, quota and
    // "site could not be loaded" answers will not change on an immediate retry.
    const isRetryable = res.status >= 500 && code === "PAGESPEED_FAILED";
    return { ok: false, error: new AppError(code, undefined, { cause }), isRetryable };
  }

  const runtimeError = findRuntimeError(body);
  if (runtimeError) {
    const cause = {
      strategy,
      runtimeError: runtimeError.code,
      detail: truncate(runtimeError.message),
    };
    return {
      ok: false,
      error: new AppError("SITE_UNREACHABLE", undefined, { cause }),
      isRetryable: false,
    };
  }

  if (typeof body !== "object" || body === null) {
    const cause = { strategy, status: res.status, reason: "non-JSON body" };
    return {
      ok: false,
      error: new AppError("PAGESPEED_FAILED", undefined, { cause }),
      isRetryable: true,
    };
  }

  return { ok: true, body };
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs one PageSpeed Insights test (all four categories) and returns the raw JSON body.
 * Retries network errors, timeouts and 5xx up to PAGESPEED.maxAttempts; never retries 4xx.
 * @throws AppError SITE_UNREACHABLE | PAGESPEED_QUOTA | PAGESPEED_TIMEOUT | PAGESPEED_FAILED
 */
export async function fetchPageSpeedReport(
  url: SafePublicUrl,
  strategy: PageSpeedStrategy,
): Promise<unknown> {
  const requestUrl = buildRequestUrl(url, strategy);

  for (let attempt = 1; ; attempt++) {
    const startedAt = Date.now();
    const result = await attemptOnce(requestUrl, strategy);
    const durationMs = Date.now() - startedAt;

    if (result.ok) {
      logger.info("pagespeed.succeeded", { strategy, attempt, durationMs });
      return result.body;
    }
    if (!result.isRetryable || attempt >= PAGESPEED.maxAttempts) {
      logger.warn("pagespeed.failed", { strategy, attempt, durationMs, code: result.error.code });
      throw result.error;
    }
    logger.warn("pagespeed.retrying", { strategy, attempt, durationMs, code: result.error.code });
    await wait(RETRY_BASE_DELAY_MS * attempt);
  }
}
