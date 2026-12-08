import type { NextRequest } from "next/server";
import { createLeadSchema } from "@/features/leads/leads.schema";
import { createLead } from "@/features/leads/server/leads.service";
import { ok, parseJsonBody, withApiHandler } from "@/lib/api-handler";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";

/** POST /api/leads → CreateLeadResult (201). Public "Request follow-up" form. */
export const POST = withApiHandler(async (req: NextRequest) => {
  await enforceRateLimit("lead", getClientIp(req));
  const input = await parseJsonBody(req, createLeadSchema);
  return ok(await createLead(input), 201);
});
