// Client-safe Zod schemas for authentication.
import { z } from "zod";

/** POST /api/auth/login */
export const loginSchema = z.object({
  email: z.email("Please enter a valid email address.").trim().toLowerCase().max(254),
  password: z.string().min(1, "Please enter your password.").max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;
