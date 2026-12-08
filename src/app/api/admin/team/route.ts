import { listTeamMembers, requireRole } from "@/features/auth/server/auth.service";
import { ok, withApiHandler } from "@/lib/api-handler";

/** GET /api/admin/team → TeamMember[] (active users, for the "Assign to" dropdown). */
export const GET = withApiHandler(async () => {
  await requireRole(["ADMIN", "MEMBER"]);
  return ok(await listTeamMembers());
});
