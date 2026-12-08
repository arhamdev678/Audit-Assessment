import type { NextRequest } from "next/server";
import { requireRole } from "@/features/auth/server/auth.service";
import {
  createProposalSchema,
  proposalListFiltersSchema,
} from "@/features/proposals/proposals.schema";
import { createProposalDraft, listProposals } from "@/features/proposals/server/proposals.service";
import { ok, parseJsonBody, withApiHandler } from "@/lib/api-handler";

/** GET /api/admin/proposals?leadId= → ProposalListItem[] */
export const GET = withApiHandler(async (req: NextRequest) => {
  await requireRole(["ADMIN", "MEMBER"]);
  const query = [...req.nextUrl.searchParams].filter(([, value]) => value !== "");
  const filters = proposalListFiltersSchema.parse(Object.fromEntries(query));
  return ok(await listProposals(filters));
});

/** POST /api/admin/proposals → { id } (201). Creates a pre-filled DRAFT. */
export const POST = withApiHandler(async (req: NextRequest) => {
  const session = await requireRole(["ADMIN", "MEMBER"]);
  const input = await parseJsonBody(req, createProposalSchema);
  return ok(await createProposalDraft(input, session), 201);
});
