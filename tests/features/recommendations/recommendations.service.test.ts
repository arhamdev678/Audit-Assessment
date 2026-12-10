import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuditView, DeviceResultView } from "@/features/audit/audit.types";
import { findAuditView } from "@/features/audit/server/audit.service";
import { requestRecommendations } from "@/features/recommendations/server/gemini.client";
import {
  saveAiFailure,
  saveAiSuccess,
} from "@/features/recommendations/server/recommendations.repository";
import { generateRecommendations } from "@/features/recommendations/server/recommendations.service";
import { AppError, messageForCode } from "@/lib/errors";

vi.mock("@/features/audit/server/audit.service", () => ({ findAuditView: vi.fn() }));
vi.mock("@/features/recommendations/server/gemini.client", () => ({
  requestRecommendations: vi.fn(),
}));
vi.mock("@/features/recommendations/server/recommendations.repository", () => ({
  saveAiSuccess: vi.fn(),
  saveAiFailure: vi.fn(),
}));
vi.mock("@/lib/logger", () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

function deviceResult(overrides: Partial<DeviceResultView> = {}): DeviceResultView {
  return {
    device: "MOBILE",
    status: "SUCCESS",
    errorCode: null,
    errorMessage: null,
    scores: { performance: 58, accessibility: 88, bestPractices: 96, seo: 90 },
    metrics: {
      firstContentfulPaintMs: 2742,
      largestContentfulPaintMs: 4321,
      totalBlockingTimeMs: 40,
      speedIndexMs: 4870,
      cumulativeLayoutShift: 0,
    },
    findings: [
      {
        id: "render-blocking-insight",
        category: "performance",
        title: "Render blocking requests",
        description: "Requests are blocking the page's initial render.",
        severity: "HIGH",
        displayValue: "Est savings of 1,200 ms",
        score: 0,
      },
    ],
    fetchedAt: "2026-12-09T09:13:51.204Z",
    ...overrides,
  };
}

function auditView(overrides: Partial<AuditView> = {}): AuditView {
  return {
    id: "audit_1",
    url: "https://example.com/",
    hostname: "example.com",
    status: "PARTIAL",
    sourceVersion: "12.8.2",
    createdAt: "2026-12-09T09:13:00.000Z",
    completedAt: "2026-12-09T09:14:00.000Z",
    results: [
      deviceResult(),
      deviceResult({
        device: "DESKTOP",
        status: "FAILED",
        errorCode: "PAGESPEED_TIMEOUT",
        findings: [],
      }),
    ],
    ai: {
      status: "PENDING",
      errorCode: null,
      errorMessage: null,
      summary: null,
      recommendations: [],
      model: null,
      generatedAt: null,
    },
    ...overrides,
  };
}

const VALID_OUTPUT = {
  summary: "The site is slow to show content on mobile.",
  recommendations: [
    {
      priority: "HIGH",
      title: "Load styles without blocking the page",
      action: "Inline the critical CSS and load the rest later.",
      reason: "Render-blocking requests delay the first paint.",
      businessBenefit: "Visitors may see your content sooner.",
      findingIds: ["render-blocking-insight"],
    },
    {
      priority: "LOW",
      title: "Add a CDN",
      action: "Use a CDN.",
      reason: "Made up.",
      businessBenefit: "Made up.",
      findingIds: ["not-in-the-audit"],
    },
  ],
};

beforeEach(() => {
  vi.mocked(findAuditView).mockReset();
  vi.mocked(requestRecommendations).mockReset();
  vi.mocked(saveAiSuccess).mockReset();
  vi.mocked(saveAiFailure).mockReset();
});

describe("generateRecommendations", () => {
  it("throws NOT_FOUND for an unknown audit", async () => {
    vi.mocked(findAuditView).mockResolvedValue(null);

    await expect(generateRecommendations("missing")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("returns the stored result without calling the model when it already succeeded", async () => {
    const stored = { ...auditView().ai, status: "SUCCESS" as const, summary: "Stored summary." };
    vi.mocked(findAuditView).mockResolvedValue(auditView({ ai: stored }));

    const result = await generateRecommendations("audit_1");

    expect(result).toEqual(stored);
    expect(requestRecommendations).not.toHaveBeenCalled();
  });

  it("does not call the model when no device was measured", async () => {
    vi.mocked(findAuditView).mockResolvedValue(
      auditView({
        status: "FAILED",
        results: [
          deviceResult({ status: "FAILED", errorCode: "SITE_UNREACHABLE", findings: [] }),
          deviceResult({
            device: "DESKTOP",
            status: "FAILED",
            errorCode: "SITE_UNREACHABLE",
            findings: [],
          }),
        ],
      }),
    );

    const result = await generateRecommendations("audit_1");

    expect(result.status).toBe("FAILED");
    expect(requestRecommendations).not.toHaveBeenCalled();
    expect(saveAiSuccess).not.toHaveBeenCalled();
  });

  it("saves only grounded recommendations from measured devices", async () => {
    vi.mocked(findAuditView).mockResolvedValue(auditView());
    vi.mocked(requestRecommendations).mockResolvedValue({
      output: VALID_OUTPUT,
      model: "gemini-test",
    });

    const result = await generateRecommendations("audit_1");

    expect(result.status).toBe("SUCCESS");
    expect(result.recommendations.map((item) => item.findingIds)).toEqual([
      ["render-blocking-insight"],
    ]);
    expect(saveAiSuccess).toHaveBeenCalledWith(
      "audit_1",
      expect.objectContaining({ model: "gemini-test", summary: VALID_OUTPUT.summary }),
    );
    const prompt = vi.mocked(requestRecommendations).mock.calls[0]?.[0];
    expect(prompt?.user).toContain("Mobile:");
    expect(prompt?.user).not.toContain("Desktop:");
  });

  it("stores AI_UNAVAILABLE and returns a FAILED view instead of throwing when the model fails", async () => {
    vi.mocked(findAuditView).mockResolvedValue(auditView());
    vi.mocked(requestRecommendations).mockRejectedValue(new AppError("AI_UNAVAILABLE"));

    const result = await generateRecommendations("audit_1");

    expect(result).toMatchObject({
      status: "FAILED",
      errorCode: "AI_UNAVAILABLE",
      recommendations: [],
    });
    expect(saveAiFailure).toHaveBeenCalledWith("audit_1", "AI_UNAVAILABLE");
    expect(saveAiSuccess).not.toHaveBeenCalled();
  });

  it("stores AI_QUOTA with the 'limit is full' message when the AI quota is used up", async () => {
    vi.mocked(findAuditView).mockResolvedValue(auditView());
    vi.mocked(requestRecommendations).mockRejectedValue(
      new AppError("AI_QUOTA", undefined, { retryAfterSeconds: 30 }),
    );

    const result = await generateRecommendations("audit_1");

    expect(result).toMatchObject({
      status: "FAILED",
      errorCode: "AI_QUOTA",
      errorMessage: messageForCode("AI_QUOTA"),
    });
    expect(saveAiFailure).toHaveBeenCalledWith("audit_1", "AI_QUOTA");
  });

  it("treats a reply that does not match the schema as a failure", async () => {
    vi.mocked(findAuditView).mockResolvedValue(auditView());
    vi.mocked(requestRecommendations).mockResolvedValue({
      output: { nope: true },
      model: "gemini-test",
    });

    const result = await generateRecommendations("audit_1");

    expect(result.status).toBe("FAILED");
    expect(saveAiFailure).toHaveBeenCalledWith("audit_1", "AI_UNAVAILABLE");
  });
});
