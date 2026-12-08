import type { NextRequest } from "next/server";
import { requireRole } from "@/features/auth/server/auth.service";
import { createNoteSchema, leadIdSchema } from "@/features/leads/leads.schema";
import { addNote } from "@/features/leads/server/leads.service";
import { ok, parseJsonBody, withApiHandler } from "@/lib/api-handler";

/** POST /api/admin/leads/[id]/notes → LeadNoteView (201) */
export const POST = withApiHandler(
  async (req: NextRequest, ctx: RouteContext<"/api/admin/leads/[id]/notes">) => {
    const session = await requireRole(["ADMIN", "MEMBER"]);
    const id = leadIdSchema.parse((await ctx.params).id);
    const input = await parseJsonBody(req, createNoteSchema);
    return ok(await addNote(id, input, session), 201);
  },
);
