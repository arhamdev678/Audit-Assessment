import type { NextRequest } from "next/server";
import { requireRole } from "@/features/auth/server/auth.service";
import { leadIdSchema, updateLeadSchema } from "@/features/leads/leads.schema";
import { getLeadDetail, updateLead } from "@/features/leads/server/leads.service";
import { ok, parseJsonBody, withApiHandler } from "@/lib/api-handler";
import { AppError } from "@/lib/errors";

type Ctx = RouteContext<"/api/admin/leads/[id]">;

/** GET /api/admin/leads/[id] → LeadDetail */
export const GET = withApiHandler(async (_req: NextRequest, ctx: Ctx) => {
  await requireRole(["ADMIN", "MEMBER"]);
  const id = leadIdSchema.parse((await ctx.params).id);
  const lead = await getLeadDetail(id);
  if (!lead) throw new AppError("NOT_FOUND");
  return ok(lead);
});

/** PATCH /api/admin/leads/[id] → LeadListItem. Status: ADMIN + MEMBER; assignment: ADMIN. */
export const PATCH = withApiHandler(async (req: NextRequest, ctx: Ctx) => {
  const session = await requireRole(["ADMIN", "MEMBER"]);
  const id = leadIdSchema.parse((await ctx.params).id);
  const input = await parseJsonBody(req, updateLeadSchema);
  return ok(await updateLead(id, input, session));
});
