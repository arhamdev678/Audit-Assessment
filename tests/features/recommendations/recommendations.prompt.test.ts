import { describe, expect, it } from "vitest";
import type { Finding } from "@/features/audit/audit.types";
import {
  buildRecommendationsPrompt,
  type RecommendationPromptInput,
} from "@/features/recommendations/server/recommendations.prompt";

function finding(overrides: Partial<Finding> & Pick<Finding, "id">): Finding {
  return {
    category: "performance",
    title: `Title of ${overrides.id}`,
    description: `Description of ${overrides.id}.`,
    severity: "MEDIUM",
    displayValue: null,
    score: 0.5,
    ...overrides,
  };
}

const INPUT: RecommendationPromptInput = {
  url: "https://example.com/",
  results: [
    {
      device: "MOBILE",
      scores: { performance: 58, accessibility: 88, bestPractices: 96, seo: null },
      findings: [
        finding({
          id: "render-blocking-insight",
          severity: "HIGH",
          displayValue: "Est savings of 1,200 ms",
        }),
        finding({ id: "color-contrast", category: "accessibility", severity: "HIGH" }),
      ],
    },
    {
      device: "DESKTOP",
      scores: { performance: 91, accessibility: 88, bestPractices: 96, seo: 90 },
      findings: [finding({ id: "render-blocking-insight", severity: "LOW" })],
    },
  ],
};

describe("buildRecommendationsPrompt", () => {
  it("contains no personal data even when the caller's object carries some", () => {
    const lead = {
      name: "Jane Tester",
      email: "jane.tester@example.com",
      businessName: "Tester Bakery Ltd",
    };
    const inputWithPii = { ...INPUT, lead, contact: lead, notes: "Called on Monday" };

    const prompt = buildRecommendationsPrompt(inputWithPii);
    const everything = `${prompt.system}\n${prompt.user}`;

    expect(everything).not.toContain("Jane Tester");
    expect(everything).not.toContain("jane.tester@example.com");
    expect(everything).not.toContain("Tester Bakery");
    expect(everything).not.toContain("Called on Monday");
    expect(everything).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
  });

  it("lists only the given findings and returns them as the grounding allow-list", () => {
    const prompt = buildRecommendationsPrompt(INPUT);

    expect([...prompt.findingIds].sort()).toEqual(["color-contrast", "render-blocking-insight"]);
    expect(prompt.user).toContain('"id": "render-blocking-insight"');
    expect(prompt.user).toContain("Est savings of 1,200 ms");
  });

  it("merges the same finding across devices and keeps its most severe instance", () => {
    const prompt = buildRecommendationsPrompt(INPUT);
    const listed: { id: string }[] = JSON.parse(prompt.user.slice(prompt.user.indexOf("[")));

    expect(listed).toHaveLength(2);
    expect(listed.find((item) => item.id === "render-blocking-insight")).toMatchObject({
      devices: ["Mobile", "Desktop"],
      severity: "HIGH",
      measured: "Est savings of 1,200 ms",
    });
  });

  it("shows measured scores and says 'not available' instead of inventing a missing one", () => {
    const prompt = buildRecommendationsPrompt(INPUT);

    expect(prompt.user).toContain("Performance 58/100");
    expect(prompt.user).toContain("SEO not available");
  });

  it("instructs the model to use only the provided findings and never invent scores", () => {
    const { system } = buildRecommendationsPrompt(INPUT);

    expect(system).toMatch(/Use ONLY the findings provided/);
    expect(system).toMatch(/Never produce or change scores/);
    expect(system).toMatch(/findingIds/);
    expect(system).toMatch(/HIGH, MEDIUM or LOW/);
    expect(system).toMatch(/JSON only/);
  });

  it("caps the number of findings sent to the model", () => {
    const many = Array.from({ length: 60 }, (_, index) => finding({ id: `audit-${index}` }));

    const prompt = buildRecommendationsPrompt({
      url: "https://example.com/",
      results: [{ device: "MOBILE", scores: INPUT.results[0]!.scores, findings: many }], // INPUT has two results
    });

    expect(prompt.findingIds.size).toBe(40);
  });
});
