import "server-only";
import { z } from "zod";
import {
  aiOutputSchema,
  recommendationSchema,
} from "@/features/recommendations/recommendations.schema";
import type { Priority, Recommendation } from "@/features/recommendations/recommendations.types";
import { AppError } from "@/lib/errors";

const PRIORITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const satisfies Record<Priority, number>;

/** Same cap as aiOutputSchema.recommendations (`.max(15)`). */
const MAX_RECOMMENDATIONS = 15;
/** Same summary rule as aiOutputSchema; items are validated one by one with recommendationSchema. */
const envelopeSchema = z.object({
  summary: aiOutputSchema.shape.summary,
  recommendations: z.array(z.unknown()),
});

export type GroundedRecommendations = {
  summary: string;
  /** Only recommendations citing real finding ids, deduped by title, sorted HIGH → LOW. */
  recommendations: Recommendation[];
  /** How many model recommendations were rejected (bad shape, unknown ids or duplicate). */
  droppedCount: number;
};

function normaliseTitle(title: string): string {
  return title.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Treats the model output as untrusted: validates it against aiOutputSchema field by field,
 * keeps only finding ids that exist in the audit, drops recommendations left with none, dedupes
 * by title and sorts HIGH → LOW. One malformed item is dropped, not fatal.
 * @throws AppError AI_UNAVAILABLE when the reply has no valid summary or recommendations list.
 */
export function groundRecommendations(
  output: unknown,
  knownFindingIds: ReadonlySet<string>,
): GroundedRecommendations {
  const envelope = envelopeSchema.safeParse(output);
  if (!envelope.success) {
    throw new AppError("AI_UNAVAILABLE", undefined, {
      cause: {
        reason: "model output does not match the schema",
        issues: envelope.error.issues.length,
      },
    });
  }

  const grounded: Recommendation[] = [];
  for (const item of envelope.data.recommendations) {
    const parsed = recommendationSchema.safeParse(item);
    if (!parsed.success) continue;

    const findingIds = [...new Set(parsed.data.findingIds)].filter((id) => knownFindingIds.has(id));
    if (findingIds.length === 0) continue;
    grounded.push({ ...parsed.data, findingIds });
  }

  // Stable sort first, so a duplicate title keeps its highest-priority version.
  const sorted = grounded.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  const seenTitles = new Set<string>();
  const unique = sorted.filter((recommendation) => {
    const key = normaliseTitle(recommendation.title);
    if (seenTitles.has(key)) return false;
    seenTitles.add(key);
    return true;
  });
  const recommendations = unique.slice(0, MAX_RECOMMENDATIONS);

  return {
    summary: envelope.data.summary,
    recommendations,
    droppedCount: envelope.data.recommendations.length - recommendations.length,
  };
}
