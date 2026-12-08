import { describe, expect, it } from "vitest";
import { PROPOSAL_DEFAULTS, SERVICE_TEMPLATES } from "@/config/proposals";
import type { AuditView, DeviceResultView, Finding } from "@/features/audit/audit.types";
import type { SelectedFinding } from "@/features/proposals/proposals.schema";
import {
  buildProposalDraft,
  formatTimelineEstimate,
  resolveFindingRefs,
} from "@/features/proposals/server/proposal-draft";
import { computeTotalCents } from "@/features/proposals/server/proposal-rules";

const NOW = new Date("2026-12-09T12:00:00Z");

function finding(overrides: Partial<Finding> & Pick<Finding, "id" | "category">): Finding {
  return {
    title: `Title of ${overrides.id}`,
    description: "Description",
    severity: "MEDIUM",
    displayValue: null,
    score: 0.4,
    ...overrides,
  };
}

function deviceResult(device: "MOBILE" | "DESKTOP", findings: Finding[]): DeviceResultView {
  return {
    device,
    status: "SUCCESS",
    errorCode: null,
    errorMessage: null,
    scores: { performance: 42, accessibility: 88, bestPractices: 92, seo: 75 },
    metrics: {
      firstContentfulPaintMs: null,
      largestContentfulPaintMs: null,
      totalBlockingTimeMs: null,
      speedIndexMs: null,
      cumulativeLayoutShift: null,
    },
    findings,
    fetchedAt: "2026-12-08T10:00:00.000Z",
  };
}

const AUDIT: AuditView = {
  id: "audit_1",
  url: "https://example.com/",
  hostname: "example.com",
  status: "COMPLETED",
  sourceVersion: "12.0.0",
  createdAt: "2026-12-08T10:00:00.000Z",
  completedAt: "2026-12-08T10:01:00.000Z",
  results: [
    deviceResult("MOBILE", [
      finding({
        id: "render-blocking-resources",
        category: "performance",
        severity: "HIGH",
        title: "Eliminate render-blocking resources",
      }),
      finding({
        id: "meta-description",
        category: "seo",
        title: "Document has no meta description",
      }),
    ]),
    deviceResult("DESKTOP", [
      finding({
        id: "render-blocking-resources",
        category: "performance",
        title: "Eliminate render-blocking resources",
      }),
    ]),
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
};

describe("resolveFindingRefs", () => {
  it("snapshots real findings and drops unknown or duplicate references", () => {
    const selected = resolveFindingRefs(
      [
        { device: "MOBILE", id: "render-blocking-resources" },
        { device: "MOBILE", id: "render-blocking-resources" },
        { device: "DESKTOP", id: "meta-description" },
        { device: "MOBILE", id: "invented-finding" },
      ],
      AUDIT,
    );

    expect(selected).toEqual([
      {
        device: "MOBILE",
        id: "render-blocking-resources",
        title: "Eliminate render-blocking resources",
        severity: "HIGH",
        category: "performance",
      },
    ]);
  });

  it("resolves nothing when the lead has no audit", () => {
    expect(resolveFindingRefs([{ device: "MOBILE", id: "meta-description" }], null)).toEqual([]);
  });
});

describe("buildProposalDraft", () => {
  const selected: SelectedFinding[] = resolveFindingRefs(
    [
      { device: "MOBILE", id: "meta-description" },
      { device: "MOBILE", id: "render-blocking-resources" },
      { device: "DESKTOP", id: "render-blocking-resources" },
    ],
    AUDIT,
  );
  const ctx = {
    businessName: "Acme Bakery",
    audit: { hostname: AUDIT.hostname, createdAt: AUDIT.createdAt },
    now: NOW,
  };

  it("adds one service line per category, in the configured order", () => {
    const draft = buildProposalDraft(selected, ctx);

    expect(draft.items.map((item) => item.service)).toEqual([
      SERVICE_TEMPLATES.performance.service,
      SERVICE_TEMPLATES.seo.service,
    ]);
    expect(draft.objectives).toEqual([
      SERVICE_TEMPLATES.performance.objective,
      SERVICE_TEMPLATES.seo.objective,
    ]);
  });

  it("lists each selected finding title once in the deliverables", () => {
    const [performance] = buildProposalDraft(selected, ctx).items;

    expect(performance?.deliverables).toEqual([
      "Eliminate render-blocking resources",
      ...SERVICE_TEMPLATES.performance.deliverables,
    ]);
  });

  it("titles the proposal after the business, falling back to the hostname", () => {
    expect(buildProposalDraft(selected, ctx).title).toBe("Website growth proposal for Acme Bakery");
    expect(buildProposalDraft(selected, { ...ctx, businessName: null }).title).toBe(
      "Website growth proposal for example.com",
    );
  });

  it("writes a factual summary from the selection only", () => {
    const { summary } = buildProposalDraft(selected, ctx);

    expect(summary).toContain("example.com");
    expect(summary).toContain("3 selected findings (1 high severity)");
    expect(summary).toContain("Performance and SEO");
  });

  it("derives the timeline range and defaults from the config", () => {
    const draft = buildProposalDraft(selected, ctx);
    const weeks = [
      SERVICE_TEMPLATES.performance.estimatedWeeks,
      SERVICE_TEMPLATES.seo.estimatedWeeks,
    ];

    expect(draft.timelineEstimate).toBe(formatTimelineEstimate(weeks));
    expect(draft.currency).toBe(PROPOSAL_DEFAULTS.currency);
    expect(draft.assumptions).toBe(PROPOSAL_DEFAULTS.assumptions);
    expect(draft.validUntil).toBe("2027-01-08");
  });

  it("creates an empty draft with no service lines when nothing was selected", () => {
    const draft = buildProposalDraft([], ctx);

    expect(draft.items).toEqual([]);
    expect(draft.objectives).toEqual([]);
    expect(draft.timelineEstimate).toBeNull();
  });
});

describe("formatTimelineEstimate", () => {
  it("shows a parallel-to-sequential range labelled as an estimate", () => {
    expect(formatTimelineEstimate([3, 2, 2])).toBe("3–7 weeks (estimate)");
  });

  it("shows a single value when there is one line", () => {
    expect(formatTimelineEstimate([1])).toBe("1 week (estimate)");
  });
});

describe("computeTotalCents", () => {
  it("sums the item prices", () => {
    expect(computeTotalCents([{ priceCents: 180_000 }, { priceCents: 100_000 }])).toBe(280_000);
  });

  it("is 0 for a proposal without items", () => {
    expect(computeTotalCents([])).toBe(0);
  });
});
