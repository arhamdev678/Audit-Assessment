import type { NextRequest } from "next/server";
import { auditListFiltersSchema } from "@/features/audit/audit.schema";
import { listAudits } from "@/features/audit/server/audit.service";
import { requireRole } from "@/features/auth/server/auth.service";
import { ok, withApiHandler } from "@/lib/api-handler";

/** GET /api/admin/audits?q=&page=&pageSize= → Paginated<AuditListItem> */
export const GET = withApiHandler(async (req: NextRequest) => {
  await requireRole(["ADMIN", "MEMBER"]);
  const query = [...req.nextUrl.searchParams].filter(([, value]) => value !== "");
  const filters = auditListFiltersSchema.parse(Object.fromEntries(query));
  return ok(await listAudits(filters));
});
