import type { NextRequest } from "next/server";
import { requireRole } from "@/features/auth/server/auth.service";
import { proposalIdSchema } from "@/features/proposals/proposals.schema";
import { markProposalSent } from "@/features/proposals/server/proposals.service";
import { ok, withApiHandler } from "@/lib/api-handler";

/** POST /api/admin/proposals/[id]/send → ProposalView (status SENT, lead → PROPOSAL_SENT). */
export const POST = withApiHandler(
  async (_req: NextRequest, ctx: RouteContext<"/api/admin/proposals/[id]/send">) => {
    const session = await requireRole(["ADMIN", "MEMBER"]);
    const id = proposalIdSchema.parse((await ctx.params).id);
    return ok(await markProposalSent(id, session));
  },
);
