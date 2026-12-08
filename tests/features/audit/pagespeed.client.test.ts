import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  classifyHttpFailure,
  fetchPageSpeedReport,
} from "@/features/audit/server/pagespeed.client";
import { AppError } from "@/lib/errors";
import type { SafePublicUrl } from "@/lib/security/url-guard";
import quotaErrorBody from "../../fixtures/pagespeed-error-quota.json";

vi.mock("@/lib/env", () => ({ env: { PAGESPEED_API_KEY: undefined } }));
vi.mock("@/lib/logger", () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

const SITE = "https://example.com/" as SafePublicUrl; // test value standing in for a guarded URL

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function googleError(status: number, message: string, reason = "badRequest") {
  return {
    error: { code: status, message, errors: [{ message, reason }], status: "INVALID_ARGUMENT" },
  };
}

async function captureError(promise: Promise<unknown>): Promise<AppError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("fetchPageSpeedReport", () => {
  it("requests all four categories for the strategy and sends no key when none is set", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { lighthouseResult: { categories: {} } }));

    await fetchPageSpeedReport(SITE, "desktop");

    const requested = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(requested.searchParams.get("url")).toBe(SITE);
    expect(requested.searchParams.get("strategy")).toBe("desktop");
    expect(requested.searchParams.getAll("category")).toEqual([
      "PERFORMANCE",
      "ACCESSIBILITY",
      "BEST_PRACTICES",
      "SEO",
    ]);
    expect(requested.searchParams.has("key")).toBe(false);
  });

  it("maps HTTP 429 to PAGESPEED_QUOTA without retrying", async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, quotaErrorBody));

    const error = await captureError(fetchPageSpeedReport(SITE, "mobile"));

    expect(error.code).toBe("PAGESPEED_QUOTA");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps a Lighthouse runtimeError in a 200 response to SITE_UNREACHABLE", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        lighthouseResult: {
          runtimeError: { code: "NO_FCP", message: "The page did not paint any content." },
          categories: {},
          audits: {},
        },
      }),
    );

    const error = await captureError(fetchPageSpeedReport(SITE, "mobile"));

    expect(error.code).toBe("SITE_UNREACHABLE");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps a 400 'could not load the page' body to SITE_UNREACHABLE without retrying", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        400,
        googleError(
          400,
          "Lighthouse returned error: FAILED_DOCUMENT_REQUEST. Lighthouse was unable to reliably load the page you requested. (Details: net::ERR_CONNECTION_REFUSED)",
        ),
      ),
    );

    const error = await captureError(fetchPageSpeedReport(SITE, "mobile"));

    expect(error.code).toBe("SITE_UNREACHABLE");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps a timeout to PAGESPEED_TIMEOUT after retrying once", async () => {
    fetchMock.mockRejectedValue(new DOMException("The operation timed out.", "TimeoutError"));

    const error = await captureError(fetchPageSpeedReport(SITE, "mobile"));

    expect(error.code).toBe("PAGESPEED_TIMEOUT");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("retries a 500 and then fails with PAGESPEED_FAILED", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(500, googleError(500, "Internal error encountered.", "backendError")),
    );

    const error = await captureError(fetchPageSpeedReport(SITE, "mobile"));

    expect(error.code).toBe("PAGESPEED_FAILED");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("returns the body when a retry after a 503 succeeds", async () => {
    const body = { lighthouseResult: { lighthouseVersion: "12.8.2" } };
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(503, googleError(503, "Backend unavailable.", "backendError")),
      )
      .mockResolvedValueOnce(jsonResponse(200, body));

    await expect(fetchPageSpeedReport(SITE, "mobile")).resolves.toEqual(body);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("never retries other 4xx answers", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(403, googleError(403, "The caller does not have permission", "forbidden")),
    );

    const error = await captureError(fetchPageSpeedReport(SITE, "mobile"));

    expect(error.code).toBe("PAGESPEED_FAILED");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps upstream details out of the user-facing message", async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, quotaErrorBody));

    const error = await captureError(fetchPageSpeedReport(SITE, "mobile"));

    expect(error.userMessage).not.toMatch(/quota metric|project_number/i);
  });
});

describe("classifyHttpFailure", () => {
  it("detects quota reasons even without a 429 status", () => {
    expect(
      classifyHttpFailure(403, googleError(403, "Daily Limit Exceeded", "dailyLimitExceeded")),
    ).toBe("PAGESPEED_QUOTA");
  });

  it("treats 'Unable to process request' as an unreachable site", () => {
    expect(
      classifyHttpFailure(
        500,
        googleError(500, "Unable to process request. Please wait a while and try again."),
      ),
    ).toBe("SITE_UNREACHABLE");
  });

  it("falls back to PAGESPEED_FAILED for anything else", () => {
    expect(classifyHttpFailure(400, googleError(400, "Invalid value at 'url'"))).toBe(
      "PAGESPEED_FAILED",
    );
    expect(classifyHttpFailure(502, "<html>Bad gateway</html>")).toBe("PAGESPEED_FAILED");
  });
});
