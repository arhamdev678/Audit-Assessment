import { describe, expect, it } from "vitest";
import { groundRecommendations } from "@/features/recommendations/server/grounding";

const KNOWN_IDS = new Set(["render-blocking-insight", "unused-javascript", "color-contrast"]);

function recommendation(overrides: Record<string, unknown> = {}) {
  return {
    priority: "MEDIUM",
    title: "Load styles without blocking the page",
    action: "Inline the critical CSS and load the rest later.",
    reason: "Render-blocking requests delay the first paint on mobile.",
    businessBenefit: "Visitors may see your content sooner and leave less often.",
    findingIds: ["render-blocking-insight"],
    ...overrides,
  };
}

describe("groundRecommendations", () => {
  it("drops recommendations that reference only unknown findings", () => {
    const output = {
      summary: "The site loads slowly on mobile.",
      recommendations: [
        recommendation(),
        recommendation({ title: "Install a CDN", findingIds: ["invented-issue"] }),
      ],
    };

    const result = groundRecommendations(output, KNOWN_IDS);

    expect(result.recommendations.map((item) => item.title)).toEqual([
      "Load styles without blocking the page",
    ]);
    expect(result.droppedCount).toBe(1);
  });

  it("keeps a recommendation but removes the unknown ids it cites", () => {
    const output = {
      summary: "Summary.",
      recommendations: [recommendation({ findingIds: ["invented-issue", "unused-javascript"] })],
    };

    const result = groundRecommendations(output, KNOWN_IDS);

    expect(result.recommendations[0]?.findingIds).toEqual(["unused-javascript"]);
  });

  it("sorts HIGH → LOW and dedupes by title, keeping the higher priority", () => {
    const output = {
      summary: "Summary.",
      recommendations: [
        recommendation({
          priority: "LOW",
          title: "Fix colour contrast",
          findingIds: ["color-contrast"],
        }),
        recommendation({ priority: "MEDIUM" }),
        recommendation({
          priority: "HIGH",
          title: "fix  COLOUR contrast",
          findingIds: ["color-contrast"],
        }),
      ],
    };

    const result = groundRecommendations(output, KNOWN_IDS);

    expect(result.recommendations.map((item) => [item.priority, item.title])).toEqual([
      ["HIGH", "fix  COLOUR contrast"],
      ["MEDIUM", "Load styles without blocking the page"],
    ]);
  });

  it("drops a single malformed recommendation instead of failing the whole reply", () => {
    const output = {
      summary: "Summary.",
      recommendations: [recommendation(), { priority: "URGENT", title: "" }],
    };

    const result = groundRecommendations(output, KNOWN_IDS);

    expect(result.recommendations).toHaveLength(1);
  });

  it("rejects a reply without a valid summary", () => {
    expect(() => groundRecommendations({ recommendations: [] }, KNOWN_IDS)).toThrow(
      /AI_UNAVAILABLE/,
    );
    expect(() => groundRecommendations("not json", KNOWN_IDS)).toThrow(/AI_UNAVAILABLE/);
  });

  it("accepts an empty list when there was nothing to recommend", () => {
    const result = groundRecommendations(
      { summary: "No failing checks.", recommendations: [] },
      KNOWN_IDS,
    );

    expect(result).toEqual({ summary: "No failing checks.", recommendations: [], droppedCount: 0 });
  });
});
