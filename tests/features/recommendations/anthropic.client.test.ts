import { afterEach, describe, expect, it, vi } from "vitest";
import { requestRecommendations } from "@/features/recommendations/server/anthropic.client";

vi.mock("@/lib/env", () => ({
  env: { ANTHROPIC_API_KEY: undefined, ANTHROPIC_MODEL: "claude-test" },
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requestRecommendations", () => {
  it("fails with AI_UNAVAILABLE immediately, without any network call, when no API key is set", async () => {
    const fetchSpy = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchSpy);

    await expect(requestRecommendations({ system: "s", user: "u" })).rejects.toMatchObject({
      code: "AI_UNAVAILABLE",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
