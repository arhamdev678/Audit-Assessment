import { logout } from "@/features/auth/server/auth.service";
import { ok, withApiHandler } from "@/lib/api-handler";

/** POST /api/auth/logout → null (deletes the session cookie). */
export const POST = withApiHandler(async () => {
  await logout();
  return ok(null);
});
