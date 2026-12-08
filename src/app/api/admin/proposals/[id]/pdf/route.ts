import type { NextRequest } from "next/server";
import { requireRole } from "@/features/auth/server/auth.service";
import { proposalIdSchema } from "@/features/proposals/proposals.schema";
import { getProposalView } from "@/features/proposals/server/proposals.service";
import { renderProposalReport } from "@/features/reports/server/reports.service";
import { withApiHandler } from "@/lib/api-handler";
import { AppError } from "@/lib/errors";

/** Keeps the header safe: only plain file-name characters survive. */
function toSafeFilename(filename: string): string {
  return filename.replace(/[^A-Za-z0-9._-]/g, "_") || "proposal.pdf";
}

/** GET /api/admin/proposals/[id]/pdf → application/pdf download. Errors use the JSON envelope. */
export const GET = withApiHandler(
  async (_req: NextRequest, ctx: RouteContext<"/api/admin/proposals/[id]/pdf">) => {
    await requireRole(["ADMIN", "MEMBER"]);
    const id = proposalIdSchema.parse((await ctx.params).id);
    const proposal = await getProposalView(id);
    if (!proposal) throw new AppError("NOT_FOUND");

    const pdf = await renderProposalReport(proposal);
    return new Response(Buffer.from(pdf.bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${toSafeFilename(pdf.filename)}"`,
        "Cache-Control": "no-store",
      },
    });
  },
);
