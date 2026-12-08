import type { NextRequest } from "next/server";
import { requireRole } from "@/features/auth/server/auth.service";
import { proposalIdSchema, updateProposalSchema } from "@/features/proposals/proposals.schema";
import { getProposalView, updateProposal } from "@/features/proposals/server/proposals.service";
import { ok, parseJsonBody, withApiHandler } from "@/lib/api-handler";
import { AppError } from "@/lib/errors";

type Ctx = RouteContext<"/api/admin/proposals/[id]">;

/** GET /api/admin/proposals/[id] → ProposalView */
export const GET = withApiHandler(async (_req: NextRequest, ctx: Ctx) => {
  await requireRole(["ADMIN", "MEMBER"]);
  const id = proposalIdSchema.parse((await ctx.params).id);
  const proposal = await getProposalView(id);
  if (!proposal) throw new AppError("NOT_FOUND");
  return ok(proposal);
});

/** PUT /api/admin/proposals/[id] → ProposalView. Stale `expectedUpdatedAt` → 409 CONFLICT. */
export const PUT = withApiHandler(async (req: NextRequest, ctx: Ctx) => {
  const session = await requireRole(["ADMIN", "MEMBER"]);
  const id = proposalIdSchema.parse((await ctx.params).id);
  const input = await parseJsonBody(req, updateProposalSchema);
  return ok(await updateProposal(id, input, session));
});
