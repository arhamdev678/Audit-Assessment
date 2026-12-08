import { getDashboardStats } from "@/features/analytics/server/analytics.service";
import { requireRole } from "@/features/auth/server/auth.service";
import { ok, withApiHandler } from "@/lib/api-handler";

/** GET /api/admin/stats → DashboardStats */
export const GET = withApiHandler(async () => {
  await requireRole(["ADMIN", "MEMBER"]);
  return ok(await getDashboardStats());
});
