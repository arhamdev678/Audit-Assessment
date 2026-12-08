import { describe, expect, it } from "vitest";
import {
  mostSpecificDeviceError,
  summariseAuditStatus,
  toAuditView,
} from "@/features/audit/server/audit.mapper";
import type { AuditRecord } from "@/features/audit/server/audit.repository";

const CREATED_AT = new Date("2026-12-09T09:00:00.000Z");

function auditRecord(overrides: Partial<AuditRecord> = {}): AuditRecord {
  return {
    id: "audit_1",
    url: "https://example.com/",
    hostname: "example.com",
    status: "PARTIAL",
    sourceVersion: "12.8.2",
    createdAt: CREATED_AT,
    completedAt: CREATED_AT,
    aiStatus: "PENDING",
    aiErrorCode: null,
    aiSummary: null,
    aiRecommendations: [],
    aiModel: null,
    aiGeneratedAt: null,
    results: [
      {
        device: "DESKTOP",
        status: "SUCCESS",
        errorCode: null,
        performanceScore: 91,
        accessibilityScore: 88,
        bestPracticesScore: 96,
        seoScore: null,
        firstContentfulPaintMs: 800,
        largestContentfulPaintMs: 1200,
        totalBlockingTimeMs: 0,
        speedIndexMs: 900,
        cumulativeLayoutShift: 0.01,
        findings: [],
        fetchedAt: CREATED_AT,
      },
    ],
    ...overrides,
  };
}

describe("summariseAuditStatus", () => {
  it("is COMPLETED, PARTIAL or FAILED depending on how many devices succeeded", () => {
    expect(summariseAuditStatus([true, true])).toBe("COMPLETED");
    expect(summariseAuditStatus([true, false])).toBe("PARTIAL");
    expect(summariseAuditStatus([false, false])).toBe("FAILED");
  });
});

describe("mostSpecificDeviceError", () => {
  it("prefers SITE_UNREACHABLE over quota, timeout and generic failures", () => {
    expect(mostSpecificDeviceError(["PAGESPEED_TIMEOUT", "SITE_UNREACHABLE"])).toBe(
      "SITE_UNREACHABLE",
    );
    expect(mostSpecificDeviceError(["PAGESPEED_FAILED", "PAGESPEED_QUOTA"])).toBe(
      "PAGESPEED_QUOTA",
    );
    expect(mostSpecificDeviceError(["PAGESPEED_FAILED", "PAGESPEED_TIMEOUT"])).toBe(
      "PAGESPEED_TIMEOUT",
    );
  });

  it("reports unrelated codes as a generic PageSpeed failure", () => {
    expect(mostSpecificDeviceError(["INTERNAL"])).toBe("PAGESPEED_FAILED");
  });
});

describe("toAuditView", () => {
  it("always returns MOBILE then DESKTOP, showing a missing row as FAILED with null scores", () => {
    const view = toAuditView(auditRecord());

    expect(view.results.map((result) => result.device)).toEqual(["MOBILE", "DESKTOP"]);
    expect(view.results[0]).toMatchObject({
      status: "FAILED",
      errorCode: "PAGESPEED_FAILED",
      scores: { performance: null, accessibility: null, bestPractices: null, seo: null },
      findings: [],
    });
  });

  it("shows a missing row as PENDING while the audit is still running", () => {
    const view = toAuditView(auditRecord({ status: "PENDING", results: [] }));

    expect(
      view.results.every((result) => result.status === "PENDING" && result.errorCode === null),
    ).toBe(true);
  });

  it("keeps null scores as null and uses ISO date strings", () => {
    const view = toAuditView(auditRecord());

    expect(view.results[1]?.scores.seo).toBeNull();
    expect(view.createdAt).toBe("2026-12-09T09:00:00.000Z");
    expect(view.results[1]?.fetchedAt).toBe("2026-12-09T09:00:00.000Z");
  });

  it("adds the catalog message for a failed device and a failed AI step", () => {
    const view = toAuditView(
      auditRecord({
        aiStatus: "FAILED",
        aiErrorCode: "AI_UNAVAILABLE",
        results: [
          {
            ...auditRecord().results[0]!, // the default record has one result
            device: "MOBILE",
            status: "FAILED",
            errorCode: "SITE_UNREACHABLE",
          },
        ],
      }),
    );

    expect(view.results[0]?.errorMessage).toMatch(/couldn't reach this website/);
    expect(view.results[0]?.findings).toEqual([]);
    expect(view.ai).toMatchObject({ status: "FAILED", errorCode: "AI_UNAVAILABLE" });
    expect(view.ai.errorMessage).toMatch(/Your scores are saved/);
  });
});
