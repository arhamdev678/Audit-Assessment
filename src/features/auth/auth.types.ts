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
