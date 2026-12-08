import type { NextRequest } from "next/server";
import { requireRole } from "@/features/auth/server/auth.service";
import { leadFiltersSchema } from "@/features/leads/leads.schema";
import { listLeads } from "@/features/leads/server/leads.service";
import { ok, withApiHandler } from "@/lib/api-handler";

/** GET /api/admin/leads?status=&q=&page=&pageSize= → Paginated<LeadListItem> */
export const GET = withApiHandler(async (req: NextRequest) => {
  await requireRole(["ADMIN", "MEMBER"]);
  // Empty params (e.g. `status=` for "all") mean "no filter".
  const query = [...req.nextUrl.searchParams].filter(([, value]) => value !== "");
  const filters = leadFiltersSchema.parse(Object.fromEntries(query));
  return ok(await listLeads(filters));
});
