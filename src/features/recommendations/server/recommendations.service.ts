import "server-only";
import { findAuditView } from "@/features/audit/server/audit.service";
import type { AiView } from "@/features/recommendations/recommendations.types";
import { requestRecommendations } from "@/features/recommendations/server/gemini.client";
import { groundRecommendations } from "@/features/recommendations/server/grounding";
import {
  buildRecommendationsPrompt,
  PROMPT_VERSION,
} from "@/features/recommendations/server/recommendations.prompt";
import {
  saveAiFailure,
  saveAiSuccess,
} from "@/features/recommendations/server/recommendations.repository";
import { AppError, isAppError, messageForCode } from "@/lib/errors";
import { logger } from "@/lib/logger";

/**
 * Returned (not stored) when no device was measured: there is nothing real to analyse, so the
 * model is never called and aiStatus stays PENDING. Not stored because nothing was attempted.
 */
const NOTHING_TO_ANALYSE: AiView = {
  status: "FAILED",
  errorCode: "AI_UNAVAILABLE",
  errorMessage: "There are no measured results for this audit, so there is nothing to analyse.",
  summary: null,
  recommendations: [],
  model: null,
  generatedAt: null,
};

type AiFailureCode = "AI_UNAVAILABLE" | "AI_QUOTA";

function failedView(code: AiFailureCode): AiView {
  return {
    status: "FAILED",
    errorCode: code,
    errorMessage: messageForCode(code),
    summary: null,
    recommendations: [],
    model: null,
    generatedAt: null,
  };
}

/**
 * Runs (or retries) the AI step for an audit using ONLY its measured findings (no personal data).
 * Idempotent: if aiStatus is already SUCCESS, returns the stored result without calling the model.
 * On model failure it stores aiStatus = FAILED + AI_UNAVAILABLE (or AI_QUOTA) and RETURNS the AiView (no throw),
 * so measured results are never affected.
 * @throws AppError NOT_FOUND (unknown audit)
 */
export async function generateRecommendations(auditId: string): Promise<AiView> {
  const audit = await findAuditView(auditId);
  if (!audit) throw new AppError("NOT_FOUND");
  if (audit.ai.status === "SUCCESS") return audit.ai;

  const measured = audit.results.filter((result) => result.status === "SUCCESS");
  if (measured.length === 0) return NOTHING_TO_ANALYSE;

  const prompt = buildRecommendationsPrompt({ url: audit.url, results: measured });
  const startedAt = Date.now();
  try {
    const completion = await requestRecommendations(prompt);
    const grounded = groundRecommendations(completion.output, prompt.findingIds);
    const generatedAt = new Date();

    await saveAiSuccess(auditId, {
      summary: grounded.summary,
      recommendations: grounded.recommendations,
      model: completion.model,
      generatedAt,
    });
    logger.info("ai.recommendations_generated", {
      auditId,
      model: completion.model,
      promptVersion: PROMPT_VERSION,
      kept: grounded.recommendations.length,
      dropped: grounded.droppedCount,
      durationMs: Date.now() - startedAt,
    });

    return {
      status: "SUCCESS",
      errorCode: null,
      errorMessage: null,
      summary: grounded.summary,
      recommendations: grounded.recommendations,
      model: completion.model,
      generatedAt: generatedAt.toISOString(),
    };
  } catch (error) {
    // Recommendations are optional: log, remember the failure, and let the page offer a retry.
    // A used-up quota is stored as AI_QUOTA so the page says "AI limit is full" and does not
    // call the model again on reload.
    const code: AiFailureCode =
      isAppError(error) && error.code === "AI_QUOTA" ? "AI_QUOTA" : "AI_UNAVAILABLE";
    logger.warn("ai.recommendations_failed", {
      auditId,
      code,
      promptVersion: PROMPT_VERSION,
      durationMs: Date.now() - startedAt,
      error,
    });
    await saveAiFailure(auditId, code);
    return failedView(code);
  }
}
