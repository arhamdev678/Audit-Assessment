// Client-safe Zod schemas for AI recommendations. Used to validate the LLM's JSON output
// (treat it as untrusted) and to read Audit.aiRecommendations back from the database.
import { z } from "zod";

export const prioritySchema = z.enum(["HIGH", "MEDIUM", "LOW"]);

export const recommendationSchema = z.object({
  priority: prioritySchema,
  /** Short imperative title, e.g. "Compress and resize hero images". */
  title: z.string().trim().min(1).max(160),
  /** What to do, concretely. */
  action: z.string().trim().min(1).max(800),
  /** Why, tied to the measured finding(s). */
  reason: z.string().trim().min(1).max(600),
  /** How it may help the business (leads, conversions, trust, reach). */
  businessBenefit: z.string().trim().min(1).max(400),
  /** Lighthouse finding ids this is based on. Must exist in the audit (enforced server-side). */
  findingIds: z.array(z.string().min(1)).min(1).max(10),
});

/** Exact JSON shape the model must return. */
export const aiOutputSchema = z.object({
  summary: z.string().trim().min(1).max(1500),
  recommendations: z.array(recommendationSchema).max(15),
});

export const recommendationsSchema = z.array(recommendationSchema);
