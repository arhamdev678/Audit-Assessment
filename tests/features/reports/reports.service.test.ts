import { describe, expect, it, vi } from "vitest";
import type { AuditView } from "@/features/audit/audit.types";
import { findAuditView } from "@/features/audit/server/audit.service";
import type { ProposalView } from "@/features/proposals/proposals.types";
import { renderAuditReport, renderProposalReport } from "@/features/reports/server/reports.service";

vi.mock("@/features/audit/server/audit.service", () => ({ findAuditView: vi.fn() }));
vi.mock("@/lib/logger", () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

/** PDF rendering takes a moment on a cold start. */
const RENDER_TIMEOUT_MS = 30_000;

const AUDIT: AuditView = {
  id: "audit_1",
  url: "https://example.com/",
  hostname: "example.com",
  status: "PARTIAL",
  sourceVersion: "12.8.2",
  createdAt: "2026-12-09T09:13:00.000Z",
  completedAt: "2026-12-09T09:14:00.000Z",
  results: [
    {
      device: "MOBILE",
      status: "SUCCESS",
      errorCode: null,
      errorMessage: null,
      scores: { performance: 58, accessibility: 88, bestPractices: 96, seo: null },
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
          description: "Requests are blocking the page's initial render, which may delay LCP.",
          severity: "HIGH",
          displayValue: "Est savings of 1,200 ms",
          score: 0,
        },
        {
          id: "meta-description",
          category: "seo",
          title: "Document does not have a meta description",
          description: "Meta descriptions may be included in search results.",
          severity: "MEDIUM",
          displayValue: null,
          score: 0,
        },
      ],
      fetchedAt: "2026-12-09T09:13:51.204Z",
    },
    {
      device: "DESKTOP",
      status: "FAILED",
      errorCode: "PAGESPEED_TIMEOUT",
      errorMessage: "The analysis took too long. Please try again.",
      scores: { performance: null, accessibility: null, bestPractices: null, seo: null },
      metrics: {
        firstContentfulPaintMs: null,
        largestContentfulPaintMs: null,
        totalBlockingTimeMs: null,
        speedIndexMs: null,
        cumulativeLayoutShift: null,
      },
      findings: [],
      fetchedAt: null,
    },
  ],
  ai: {
    status: "SUCCESS",
    errorCode: null,
    errorMessage: null,
    summary:
      "The site shows content slowly on mobile, mainly because styles block the first paint.",
    recommendations: [
      {
        priority: "HIGH",
        title: "Load styles without blocking the page",
        action: "Inline the critical CSS and load the rest later.",
        reason: "Render-blocking requests delay the first paint by about 1.2 s on mobile.",
        businessBenefit: "Visitors may see your content sooner and leave less often.",
        findingIds: ["render-blocking-insight"],
      },
      {
        priority: "LOW",
        title: "Add a meta description",
        action: "Write a short summary of the page in the meta description tag.",
        reason: "The page has no meta description.",
        businessBenefit: "Search results can show a clearer summary of your business.",
        findingIds: ["meta-description"],
      },
    ],
    model: "claude-test",
    generatedAt: "2026-12-09T09:15:00.000Z",
  },
};

const PROPOSAL: ProposalView = {
  id: "proposal_1",
  status: "DRAFT",
  title: "Website Speed & SEO Fix — Example Bakery",
  summary: "A focused plan to make the website faster on mobile and easier to find.",
  objectives: ["Show content faster on mobile", "Improve search result snippets"],
  selectedFindings: [
    {
      device: "MOBILE",
      id: "render-blocking-insight",
      title: "Render blocking requests",
      severity: "HIGH",
      category: "performance",
    },
  ],
  timelineEstimate: "3–4 weeks",
  currency: "USD",
  assumptions: "Access to hosting and the CMS is provided in week one.",
  validUntil: "2027-01-08",
  sentAt: null,
  createdAt: "2026-12-09T10:00:00.000Z",
  updatedAt: "2026-12-09T11:00:00.000Z",
  totalCents: 245_000,
  items: [
    {
      id: "item_1",
      position: 0,
      service: "Performance optimisation",
      description: "Remove render-blocking styles and scripts.",
      deliverables: ["Critical CSS", "Deferred scripts"],
      estimatedWeeks: 2,
      priceCents: 180_000,
    },
    {
      id: "item_2",
      position: 1,
      service: "On-page SEO",
      description: null,
      deliverables: [],
      estimatedWeeks: null,
      priceCents: 65_000,
    },
  ],
  lead: {
    id: "lead_1",
    name: "Test Person",
    email: "test.person@example.com",
    businessName: "Example Bakery",
  },
  audit: { id: "audit_1", url: "https://example.com/", createdAt: "2026-12-09T09:13:00.000Z" },
  createdBy: { id: "user_1", name: "Admin Tester" },
};

function pdfHeader(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes.slice(0, 5));
}

describe("renderAuditReport", () => {
  it(
    "renders a PDF with a dated, hostname-based filename",
    async () => {
      vi.mocked(findAuditView).mockResolvedValue(AUDIT);

      const pdf = await renderAuditReport("audit_1");

      expect(pdfHeader(pdf.bytes)).toBe("%PDF-");
      expect(pdf.bytes.length).toBeGreaterThan(1_000);
      expect(pdf.filename).toBe("nexora-audit-example.com-2026-12-09.pdf");
    },
    RENDER_TIMEOUT_MS,
  );

  it(
    "renders when AI recommendations failed",
    async () => {
      vi.mocked(findAuditView).mockResolvedValue({
        ...AUDIT,
        ai: {
          ...AUDIT.ai,
          status: "FAILED",
          errorCode: "AI_UNAVAILABLE",
          summary: null,
          recommendations: [],
        },
      });

      const pdf = await renderAuditReport("audit_1");

      expect(pdfHeader(pdf.bytes)).toBe("%PDF-");
    },
    RENDER_TIMEOUT_MS,
  );

  it("throws NOT_FOUND for an unknown audit", async () => {
    vi.mocked(findAuditView).mockResolvedValue(null);

    await expect(renderAuditReport("missing")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("renderProposalReport", () => {
  it(
    "renders a PDF with a slugged, dated filename",
    async () => {
      const pdf = await renderProposalReport(PROPOSAL);

      expect(pdfHeader(pdf.bytes)).toBe("%PDF-");
      expect(pdf.filename).toBe(
        "nexora-proposal-website-speed-seo-fix-example-bakery-2026-12-09.pdf",
      );
    },
    RENDER_TIMEOUT_MS,
  );

  it(
    "renders a proposal with no services yet",
    async () => {
      const pdf = await renderProposalReport({
        ...PROPOSAL,
        items: [],
        totalCents: 0,
        summary: null,
      });

      expect(pdfHeader(pdf.bytes)).toBe("%PDF-");
    },
    RENDER_TIMEOUT_MS,
  );
});
