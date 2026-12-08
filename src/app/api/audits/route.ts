import type { NextRequest } from "next/server";
import { createAuditSchema } from "@/features/audit/audit.schema";
import { createAudit } from "@/features/audit/server/audit.service";
import { ok, parseJsonBody, withApiHandler } from "@/lib/api-handler";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { normalizePublicUrl } from "@/lib/security/url-guard";

/**
 * Two Lighthouse runs (mobile + desktop) run in parallel; each may take up to 90 s and be
 * retried once on a 5xx/timeout, so allow up to 5 minutes (Vercel's Fluid compute default max).
 */
export const maxDuration = 300;

export const POST = withApiHandler(async (req: NextRequest) => {
  const ip = getClientIp(req);
  const input = await parseJsonBody(req, createAuditSchema);
  // Cheap format/SSRF checks first, so typos don't use up the visitor's audit quota.
  // The service re-runs the full guard (incl. DNS) before anything is fetched.
  normalizePublicUrl(input.url);
  await enforceRateLimit("audit", ip);
  const result = await createAudit(input, { requesterIp: ip });
  return ok(result, 201);
});
