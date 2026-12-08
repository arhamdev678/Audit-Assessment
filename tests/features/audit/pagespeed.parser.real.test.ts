import { describe, expect, it } from "vitest";
import { parsePageSpeedReport } from "@/features/audit/server/pagespeed.parser";
import realResponse from "../../fixtures/pagespeed-real-example-com-mobile.json";

// A real PageSpeed Insights v5 response (https://example.com, mobile, Lighthouse 13.7.0) captured on
// 9 Dec 2026. Only the screenshot images and i18n strings were removed to keep the file small.
describe("parsePageSpeedReport with a real PageSpeed response", () => {
  const report = parsePageSpeedReport(structuredClone(realResponse));

  it("reads the four category scores as Google returned them", () => {
    expect(report.scores).toEqual({
      performance: 100,
      accessibility: 96,
      bestPractices: 100,
      seo: 80,
    });
  });

  it("reads every core metric as a number", () => {
    for (const value of Object.values(report.metrics)) {
      expect(typeof value).toBe("number");
    }
  });

  it("produces findings with an id, a title and a known severity", () => {
    expect(report.findings.length).toBeGreaterThan(0);
    for (const finding of report.findings) {
      expect(finding.id).not.toBe("");
      expect(finding.title).not.toBe("");
      expect(["HIGH", "MEDIUM", "LOW", "INFO"]).toContain(finding.severity);
    }
  });

  it("keeps no screenshots or large detail blobs in the stored evidence", () => {
    const stored = JSON.stringify(report.raw);
    expect(stored).not.toContain("data:image");
    expect(stored.length).toBeLessThan(JSON.stringify(realResponse).length);
  });
});
