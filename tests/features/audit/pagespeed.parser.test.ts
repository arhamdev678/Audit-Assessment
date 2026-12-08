import { describe, expect, it } from "vitest";
import {
  deriveSeverity,
  parsePageSpeedReport,
  toPlainDescription,
} from "@/features/audit/server/pagespeed.parser";
import { AppError } from "@/lib/errors";
import fixture from "../../fixtures/pagespeed-example-mobile.json";

/** Fresh deep copy so a test can delete or change fields without affecting the others. */
function loadFixture(): Record<string, unknown> & { lighthouseResult: Record<string, unknown> } {
  return structuredClone(fixture);
}

describe("parsePageSpeedReport", () => {
  it("converts category scores from 0–1 to rounded 0–100", () => {
    const report = parsePageSpeedReport(loadFixture());

    expect(report.scores).toEqual({
      performance: 58,
      accessibility: 88,
      bestPractices: 96,
      seo: 90,
    });
  });

  it("returns null, never 0, for a category PageSpeed did not return", () => {
    const body = loadFixture();
    const categories = body.lighthouseResult.categories as Record<string, unknown>;
    delete categories.seo;
    (categories.accessibility as { score: number | null }).score = null;

    const report = parsePageSpeedReport(body);

    expect(report.scores.seo).toBeNull();
    expect(report.scores.accessibility).toBeNull();
    expect(report.scores.performance).toBe(58);
  });

  it("reads core metrics from numericValue, rounding milliseconds and keeping CLS exact", () => {
    const report = parsePageSpeedReport(loadFixture());

    expect(report.metrics).toEqual({
      firstContentfulPaintMs: 2742,
      largestContentfulPaintMs: 4321,
      totalBlockingTimeMs: 40,
      speedIndexMs: 4870,
      cumulativeLayoutShift: 0,
    });
  });

  it("returns null for a missing metric instead of inventing a value", () => {
    const body = loadFixture();
    delete (body.lighthouseResult.audits as Record<string, unknown>)["largest-contentful-paint"];

    const report = parsePageSpeedReport(body);

    expect(report.metrics.largestContentfulPaintMs).toBeNull();
  });

  it("keeps only failing or improvable audits, sorted HIGH → INFO", () => {
    const report = parsePageSpeedReport(loadFixture());

    expect(report.findings.map((finding) => [finding.id, finding.severity])).toEqual([
      ["render-blocking-insight", "HIGH"],
      ["largest-contentful-paint", "HIGH"],
      ["color-contrast", "HIGH"],
      ["unused-javascript", "MEDIUM"],
      ["first-contentful-paint", "MEDIUM"],
      ["speed-index", "MEDIUM"],
      ["heading-order", "MEDIUM"],
      ["errors-in-console", "MEDIUM"],
      ["meta-description", "MEDIUM"],
      ["cache-insight", "LOW"],
    ]);
  });

  it("skips passing, manual, not-applicable, errored, hidden and savings-free informative audits", () => {
    const report = parsePageSpeedReport(loadFixture());
    const ids = report.findings.map((finding) => finding.id);

    for (const skipped of [
      "total-blocking-time",
      "link-name",
      "structured-data",
      "uses-responsive-images",
      "robots-txt",
      "screenshot-thumbnails",
      "final-screenshot",
      "third-party-summary",
    ]) {
      expect(ids).not.toContain(skipped);
    }
  });

  it("strips markdown links and the trailing 'Learn more' sentence from descriptions", () => {
    const report = parsePageSpeedReport(loadFixture());
    const byId = new Map(report.findings.map((finding) => [finding.id, finding]));

    expect(byId.get("color-contrast")?.description).toBe(
      "Low-contrast text is difficult or impossible for many users to read.",
    );
    expect(byId.get("render-blocking-insight")?.description).toContain(
      "Deferring or inlining can move",
    );
    for (const finding of report.findings) {
      expect(finding.description).not.toMatch(/\]\(|https?:\/\//);
    }
  });

  it("keeps the Lighthouse display value and score on each finding", () => {
    const report = parsePageSpeedReport(loadFixture());
    const renderBlocking = report.findings.find(
      (finding) => finding.id === "render-blocking-insight",
    );

    expect(renderBlocking).toMatchObject({
      category: "performance",
      title: "Render blocking requests",
      displayValue: "Est savings of 1,200 ms",
      score: 0,
    });
  });

  it("reports the Lighthouse version and fetch time for attribution", () => {
    const report = parsePageSpeedReport(loadFixture());

    expect(report.sourceVersion).toBe("12.8.2");
    expect(report.fetchedAt).toBe("2026-12-09T09:13:51.204Z");
  });

  it("trims the raw payload: no screenshots, details blobs, i18n or stack packs", () => {
    const report = parsePageSpeedReport(loadFixture());
    const serialized = JSON.stringify(report.raw);

    expect(serialized).not.toContain("data:image");
    expect(serialized).not.toContain("fullPageScreenshot");
    expect(serialized).not.toContain("i18n");
    expect(serialized).not.toContain("stackPacks");
    expect(serialized).not.toContain('"details"');
    expect(Object.keys(report.raw.audits)).toEqual(
      expect.arrayContaining([
        "render-blocking-insight",
        "largest-contentful-paint",
        "total-blocking-time",
      ]),
    );
    expect(report.raw.categories.performance).toEqual({ title: "Performance", score: 0.58 });
    expect(report.raw.finalUrl).toBe("https://example.com/");
  });

  it("ignores a malformed audit instead of failing the whole report", () => {
    const body = loadFixture();
    (body.lighthouseResult.audits as Record<string, unknown>)["color-contrast"] = { score: "bad" };

    const report = parsePageSpeedReport(body);

    expect(report.findings.map((finding) => finding.id)).not.toContain("color-contrast");
    expect(report.scores.performance).toBe(58);
  });

  it("throws PAGESPEED_FAILED when there is no lighthouseResult", () => {
    expect(() => parsePageSpeedReport({ kind: "pagespeedonline#result" })).toThrow(AppError);
    expect(() => parsePageSpeedReport(null)).toThrow(/PAGESPEED_FAILED/);
  });
});

describe("deriveSeverity", () => {
  it("rates large estimated savings as HIGH whatever the score", () => {
    expect(deriveSeverity({ score: 0.8, weight: 0, savingsMs: 1500 })).toBe("HIGH");
  });

  it("rates a failing heavily weighted audit as HIGH and a failing light one as MEDIUM", () => {
    expect(deriveSeverity({ score: 0, weight: 7, savingsMs: 0 })).toBe("HIGH");
    expect(deriveSeverity({ score: 0, weight: 1, savingsMs: 0 })).toBe("MEDIUM");
  });

  it("rates an average weighted audit as MEDIUM and an average unweighted one as LOW", () => {
    expect(deriveSeverity({ score: 0.7, weight: 10, savingsMs: 0 })).toBe("MEDIUM");
    expect(deriveSeverity({ score: 0.7, weight: 0, savingsMs: 0 })).toBe("LOW");
  });

  it("rates unscored audits by savings: MEDIUM from 100 ms, otherwise INFO", () => {
    expect(deriveSeverity({ score: null, weight: 0, savingsMs: 250 })).toBe("MEDIUM");
    expect(deriveSeverity({ score: null, weight: 0, savingsMs: 0 })).toBe("INFO");
  });
});

describe("toPlainDescription", () => {
  it("keeps link text and removes the URL", () => {
    expect(toPlainDescription("Use [lazy loading](https://web.dev/lazy) for images.")).toBe(
      "Use lazy loading for images.",
    );
  });
});
