import type { NextRequest } from "next/server";
import { renderAuditReport } from "@/features/reports/server/reports.service";
import { withApiHandler } from "@/lib/api-handler";

/** PDF rendering is CPU-bound and usually takes a second or two. */
export const maxDuration = 60;

export const GET = withApiHandler(
  async (_req: NextRequest, ctx: RouteContext<"/api/audits/[id]/report">) => {
    const { id } = await ctx.params;
    const pdf = await renderAuditReport(id);
    return new Response(new Uint8Array(pdf.bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${pdf.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  },
);
