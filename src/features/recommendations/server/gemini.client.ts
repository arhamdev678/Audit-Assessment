import "server-only";
import { z } from "zod";
import { AI } from "@/config/limits";
import { aiOutputSchema } from "@/features/recommendations/recommendations.schema";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

/** Wait before the single retry of a network error, timeout or 5xx. */
const RETRY_DELAY_MS = 1_000;

/**
 * JSON schema built from the shared Zod schema. Gemini constrains the reply to this shape;
 * grounding.ts still re-validates every field with the full Zod schema afterwards.
 */
const RESPONSE_SCHEMA: Record<string, unknown> = (() => {
  // Gemini does not need the "$schema" dialect marker; drop it.
  const schema: Record<string, unknown> = { ...z.toJSONSchema(aiOutputSchema) };
  delete schema.$schema;
  return schema;
})();

export type RecommendationsPrompt = { system: string; user: string };

export type ModelCompletion = {
  /** Parsed JSON from the model. Untrusted: validate and ground it before use. */
  output: unknown;
  /** Model id that actually answered, for attribution. */
  model: string;
};

/**
 * When Google says the quota is used up, every visitor would get the same answer for a while.
 * Until this time we answer AI_QUOTA at once, without calling Google again (no wasted requests).
 * Kept in memory: each server instance learns it from its own first 429.
 */
let quotaBlockedUntil = 0;

/** Test helper: forget any quota cooldown. */
export function resetQuotaCooldown(): void {
  quotaBlockedUntil = 0;
}

type GeminiPart = { text?: string; thought?: boolean };
type GeminiResponse = {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  modelVersion?: string;
};
type GeminiErrorBody = {
  error?: { status?: string; details?: { "@type"?: string; retryDelay?: string }[] };
};

type Attempt =
  { ok: true; completion: ModelCompletion } | { ok: false; error: AppError; isRetryable: boolean };

function unavailable(cause: unknown): AppError {
  return new AppError("AI_UNAVAILABLE", undefined, { cause });
}

function quotaError(retryAfterSeconds: number, cause: unknown): AppError {
  return new AppError("AI_QUOTA", undefined, { cause, retryAfterSeconds });
}

/** "37s" or "1.5s" from Google's RetryInfo → whole seconds (at least 1). */
export function parseRetryDelaySeconds(body: unknown): number | null {
  const details = (body as GeminiErrorBody | null)?.error?.details ?? [];
  const delay = details.find((detail) => typeof detail.retryDelay === "string")?.retryDelay;
  const seconds = delay ? Number.parseFloat(delay) : Number.NaN;
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null;
}

/** Joins the answer text, skipping the model's "thought" parts. */
function answerText(parts: GeminiPart[]): string {
  return parts
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("");
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function callOnce(prompt: RecommendationsPrompt, apiKey: string): Promise<Attempt> {
  let response: Response;
  try {
    response = await fetch(`${ENDPOINT}/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: prompt.system }] },
        contents: [{ role: "user", parts: [{ text: prompt.user }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: RESPONSE_SCHEMA,
          maxOutputTokens: AI.maxOutputTokens,
          // Turning measured findings into plain advice is simple: keep thinking short.
          thinkingConfig: { thinkingLevel: "low" },
        },
      }),
      signal: AbortSignal.timeout(AI.timeoutMs),
    });
  } catch (error) {
    const type = error instanceof Error ? error.name : "unknown";
    return { ok: false, error: unavailable({ type }), isRetryable: true };
  }

  const body = await readJson(response);

  if (response.status === 429) {
    const seconds = parseRetryDelaySeconds(body) ?? AI.quotaCooldownSeconds;
    return { ok: false, error: quotaError(seconds, { status: 429 }), isRetryable: false };
  }
  if (!response.ok) {
    const status = (body as GeminiErrorBody | null)?.error?.status;
    return {
      ok: false,
      error: unavailable({ status: response.status, googleStatus: status }),
      isRetryable: response.status >= 500,
    };
  }

  const reply = (body ?? {}) as GeminiResponse;
  const candidate = reply.candidates?.[0];
  // A blocked prompt, a safety stop or a reply cut off at the token limit does not match the schema.
  if (reply.promptFeedback?.blockReason || candidate?.finishReason !== "STOP") {
    return {
      ok: false,
      error: unavailable({
        blockReason: reply.promptFeedback?.blockReason,
        finishReason: candidate?.finishReason,
      }),
      isRetryable: false,
    };
  }

  try {
    const output: unknown = JSON.parse(answerText(candidate.content?.parts ?? []));
    return { ok: true, completion: { output, model: reply.modelVersion ?? env.GEMINI_MODEL } };
  } catch {
    return {
      ok: false,
      error: unavailable({ reason: "reply was not valid JSON" }),
      isRetryable: false,
    };
  }
}

/**
 * Sends the prompt to Google Gemini and returns its JSON reply.
 * - No GEMINI_API_KEY → AI_UNAVAILABLE at once, without a network call.
 * - Quota used up (HTTP 429) → AI_QUOTA, never retried; later calls skip Google until the cooldown ends.
 * - Network error, timeout or 5xx → retried once after 1 s.
 * @throws AppError AI_QUOTA | AI_UNAVAILABLE
 */
export async function requestRecommendations(
  prompt: RecommendationsPrompt,
): Promise<ModelCompletion> {
  if (!env.GEMINI_API_KEY) throw unavailable("GEMINI_API_KEY is not configured");

  const now = Date.now();
  if (now < quotaBlockedUntil) {
    const seconds = Math.ceil((quotaBlockedUntil - now) / 1000);
    throw quotaError(seconds, { reason: "quota cooldown active, Google not called" });
  }

  for (let attempt = 1; ; attempt++) {
    const result = await callOnce(prompt, env.GEMINI_API_KEY);
    if (result.ok) return result.completion;

    if (result.error.code === "AI_QUOTA") {
      quotaBlockedUntil = Date.now() + (result.error.retryAfterSeconds ?? 0) * 1000;
    }
    if (!result.isRetryable || attempt > AI.maxRetries) throw result.error;

    logger.warn("ai.retrying", { attempt, code: result.error.code });
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  }
}
