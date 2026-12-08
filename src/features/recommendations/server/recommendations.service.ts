import "server-only";
import type { AiView } from "@/features/recommendations/recommendations.types";

// CONTRACT STUB — owned by the visitor-backend agent. Keep this exact signature.

/**
 * Runs (or retries) the AI step for an audit using ONLY its measured findings (no personal data).
 * Idempotent: if aiStatus is already SUCCESS, returns the stored result without calling the model.
 * On model failure it stores aiStatus = FAILED + AI_UNAVAILABLE and RETURNS the AiView (no throw),
 * so measured results are never affected.
 * @throws AppError NOT_FOUND (unknown audit)
 */
export async function generateRecommendations(auditId: string): Promise<AiView> {
  void auditId;
  throw new Error("Not implemented: generateRecommendations");
}
