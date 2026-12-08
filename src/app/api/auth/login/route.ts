import type { NextRequest } from "next/server";
import { loginSchema } from "@/features/auth/auth.schema";
import { login } from "@/features/auth/server/auth.service";
import { ok, parseJsonBody, withApiHandler } from "@/lib/api-handler";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";

/** POST /api/auth/login → Session (sets the httpOnly session cookie). */
export const POST = withApiHandler(async (req: NextRequest) => {
  const input = await parseJsonBody(req, loginSchema);
  await enforceRateLimit("login", `${getClientIp(req)}:${input.email}`);
  const session = await login(input);
  return ok(session);
});
