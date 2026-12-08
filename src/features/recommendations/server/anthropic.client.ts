import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { AI } from "@/config/limits";
import { aiOutputSchema } from "@/features/recommendations/recommendations.schema";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";

/**
 * Turning a short list of findings into plain-language advice is a simple task: low effort keeps
 * thinking short, so the answer fits AI.maxOutputTokens and arrives well inside AI.timeoutMs.
 */
const EFFORT = "low";

/**
 * JSON-schema output format built from the shared Zod schema. The API constrains the reply to
 * this shape; the SDK strips constraints the API does not support (lengths, item counts), and
 * grounding.ts re-validates every field with the full Zod schema afterwards.
 */
const OUTPUT_FORMAT = zodOutputFormat(aiOutputSchema);

export type RecommendationsPrompt = { system: string; user: string };

export type ModelCompletion = {
  /** Parsed JSON from the model. Untrusted: validate and ground it before use. */
  output: unknown;
  /** Model id that actually answered, for attribution. */
  model: string;
};

let client: Anthropic | null = null;

function getClient(apiKey: string): Anthropic {
  client ??= new Anthropic({ apiKey, timeout: AI.timeoutMs, maxRetries: AI.maxRetries });
  return client;
}

/** Log-safe description of an SDK failure (no request body, no key). */
function describeSdkError(error: unknown): Record<string, unknown> {
  if (error instanceof Anthropic.APIError) {
    return { type: error.name, status: error.status, requestId: error.requestID };
  }
  return { type: error instanceof Error ? error.name : "unknown" };
}

function unavailable(cause: unknown): AppError {
  return new AppError("AI_UNAVAILABLE", undefined, { cause });
}

/**
 * Sends the prompt to Claude and returns its JSON reply.
 * Without ANTHROPIC_API_KEY it fails immediately, without any network call.
 * @throws AppError AI_UNAVAILABLE (missing key, API/network error, timeout, refusal, cut-off or non-JSON reply)
 */
export async function requestRecommendations(
  prompt: RecommendationsPrompt,
): Promise<ModelCompletion> {
  if (!env.ANTHROPIC_API_KEY) throw unavailable("ANTHROPIC_API_KEY is not configured");

  let message: Anthropic.Message;
  try {
    message = await getClient(env.ANTHROPIC_API_KEY).messages.create({
      model: env.ANTHROPIC_MODEL,
      max_tokens: AI.maxOutputTokens,
      system: prompt.system,
      messages: [{ role: "user", content: prompt.user }],
      output_config: { effort: EFFORT, format: OUTPUT_FORMAT },
    });
  } catch (error) {
    throw unavailable(describeSdkError(error));
  }

  // A refusal or a reply cut off at max_tokens does not match the schema: treat it as a failure.
  if (message.stop_reason === "refusal" || message.stop_reason === "max_tokens") {
    throw unavailable({ stopReason: message.stop_reason, requestId: message.id });
  }

  const text = message.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("");
  try {
    return { output: JSON.parse(text), model: message.model };
  } catch {
    throw unavailable({ reason: "reply was not valid JSON", requestId: message.id });
  }
}
