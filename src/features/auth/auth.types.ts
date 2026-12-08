// Client-safe auth types.
import type { Role } from "@/generated/prisma/enums";

export type { Role };

/** The signed-in team member. Stored (minimal) in the JWT session cookie. */
export type Session = {
  userId: string;
  role: Role;
  name: string;
  email: string;
};

/**
 * Admin auth routes. `expiredLogin` is used when a signed cookie is no longer backed by an
 * active user: the proxy then clears the cookie instead of bouncing back to /admin (no loop).
 */
export const AUTH_PATHS = {
  login: "/admin/login",
  home: "/admin",
  expiredParam: "expired",
  expiredLogin: "/admin/login?expired=1",
} as const;
