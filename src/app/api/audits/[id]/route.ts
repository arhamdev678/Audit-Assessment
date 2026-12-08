import type { NextRequest } from "next/server";
import { findAuditView } from "@/features/audit/server/audit.service";
import { ok, withApiHandler } from "@/lib/api-handler";
import { AppError } from "@/lib/errors";

export const GET = withApiHandler(
  async (_req: NextRequest, ctx: RouteContext<"/api/audits/[id]">) => {
    const { id } = await ctx.params;
    const audit = await findAuditView(id);
    if (!audit) throw new AppError("NOT_FOUND");
    return ok(audit);
  },
);
