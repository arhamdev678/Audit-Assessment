import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  parseRetryDelaySeconds,
  requestRecommendations,
  resetQuotaCooldown,
} from "@/features/recommendations/server/gemini.client";
import { env } from "@/lib/env";

vi.mock("@/lib/env", () => ({
  env: { GEMINI_API_KEY: "test-key" as string | undefined, GEMINI_MODEL: "gemini-test" },
}));

const PROMPT = { system: "s", user: "u" };

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function successBody(text: string, finishReason = "STOP") {
  return {
    candidates: [
      {
        content: { parts: [{ text: "thinking…", thought: true }, { text }] },
        finishReason,
      },
    ],
    modelVersion: "gemini-test-001",
  };
}

const QUOTA_BODY = {
  error: {
    code: 429,
    status: "RESOURCE_EXHAUSTED",
    details: [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "37s" }],
  },
};

let fetchSpy: ReturnType<typeof vi.fn<typeof fetch>>;

beforeEach(() => {
  resetQuotaCooldown();
  env.GEMINI_API_KEY = "test-key";
  fetchSpy = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchSpy);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("requestRecommendations", () => {
  it("fails with AI_UNAVAILABLE immediately, without any network call, when no API key is set", async () => {
    env.GEMINI_API_KEY = undefined;

    await expect(requestRecommendations(PROMPT)).rejects.toMatchObject({
      code: "AI_UNAVAILABLE",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("returns the parsed JSON answer, skipping thought parts, and the model version", async () => {
    fetchSpy.mockResolvedValueOnce(jsonResponse(200, successBody('{"summary":"ok"}')));

    await expect(requestRecommendations(PROMPT)).resolves.toEqual({
      output: { summary: "ok" },
      model: "gemini-test-001",
    });
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(String(url)).toContain("/models/gemini-test:generateContent");
    expect((init?.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
  });

  it("maps a quota error (429) to AI_QUOTA with Google's retry delay, and does not retry", async () => {
    fetchSpy.mockResolvedValue(jsonResponse(429, QUOTA_BODY));

    await expect(requestRecommendations(PROMPT)).rejects.toMatchObject({
      code: "AI_QUOTA",
      retryAfterSeconds: 37,
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("does not call Google again while the quota cooldown is active", async () => {
    fetchSpy.mockResolvedValue(jsonResponse(429, QUOTA_BODY));
    await expect(requestRecommendations(PROMPT)).rejects.toMatchObject({ code: "AI_QUOTA" });

    await expect(requestRecommendations(PROMPT)).rejects.toMatchObject({ code: "AI_QUOTA" });
    await expect(requestRecommendations(PROMPT)).rejects.toMatchObject({ code: "AI_QUOTA" });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("calls Google again after the cooldown has passed", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    fetchSpy.mockResolvedValueOnce(jsonResponse(429, QUOTA_BODY));
    await expect(requestRecommendations(PROMPT)).rejects.toMatchObject({ code: "AI_QUOTA" });

    vi.setSystemTime(Date.now() + 38_000);
    fetchSpy.mockResolvedValueOnce(jsonResponse(200, successBody('{"summary":"back"}')));

    await expect(requestRecommendations(PROMPT)).resolves.toMatchObject({
      output: { summary: "back" },
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("retries a 5xx error once, then succeeds", async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse(503, { error: { status: "UNAVAILABLE" } }))
      .mockResolvedValueOnce(jsonResponse(200, successBody('{"summary":"ok"}')));

    await expect(requestRecommendations(PROMPT)).resolves.toMatchObject({
      output: { summary: "ok" },
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("does not retry a 4xx error such as a bad key", async () => {
    fetchSpy.mockResolvedValue(jsonResponse(403, { error: { status: "PERMISSION_DENIED" } }));

    await expect(requestRecommendations(PROMPT)).rejects.toMatchObject({
      code: "AI_UNAVAILABLE",
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("treats a reply cut off at the token limit as AI_UNAVAILABLE", async () => {
    fetchSpy.mockResolvedValueOnce(jsonResponse(200, successBody('{"summ', "MAX_TOKENS")));

    await expect(requestRecommendations(PROMPT)).rejects.toMatchObject({
      code: "AI_UNAVAILABLE",
    });
  });
});

describe("parseRetryDelaySeconds", () => {
  it("reads Google's RetryInfo delay and rounds up", () => {
    expect(parseRetryDelaySeconds(QUOTA_BODY)).toBe(37);
    expect(parseRetryDelaySeconds({ error: { details: [{ retryDelay: "1.2s" }] } })).toBe(2);
  });

  it("returns null when there is no usable delay", () => {
    expect(parseRetryDelaySeconds({ error: {} })).toBeNull();
    expect(parseRetryDelaySeconds(null)).toBeNull();
  });
});
