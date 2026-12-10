import type { NextRequest } from "next/server";
import { generateRecommendations } from "@/features/recommendations/server/recommendations.service";
import { ok, withApiHandler } from "@/lib/api-handler";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";

/** One Gemini call (45 s timeout, at most 1 retry on 5xx/network errors) plus two small DB queries. */
export const maxDuration = 120;

export const POST = withApiHandler(
  async (req: NextRequest, ctx: RouteContext<"/api/audits/[id]/recommendations">) => {
    await enforceRateLimit("aiRetry", getClientIp(req));
    const { id } = await ctx.params;
    // AI failures come back as 200 with ai.status "FAILED"; only an unknown id throws (404).
    return ok(await generateRecommendations(id));
  },
);
