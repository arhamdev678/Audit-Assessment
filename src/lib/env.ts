import "server-only";
import { z } from "zod";

/** Treat empty strings in .env (KEY="") as "not set". */
const optionalSecret = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().min(1).optional(),
);

/**
 * The only place that reads process.env. Validated once at startup so a missing or
 * malformed variable fails fast with a clear message instead of deep inside a request.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url(),
  /**
   * Optional so the app can boot without it, but required in practice: Google's keyless
   * quota can be 0 requests/day, which makes every audit fail with PAGESPEED_QUOTA.
   */
  PAGESPEED_API_KEY: optionalSecret,
  /** Optional: without a key the AI step fails gracefully with AI_UNAVAILABLE. */
  ANTHROPIC_API_KEY: optionalSecret,
  ANTHROPIC_MODEL: z.string().min(1).default("claude-sonnet-5-5"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  APP_URL: z.url(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    // Names only — never print values, they may be secrets.
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${problems}\nSee .env.example.`);
  }
  return result.data;
}

export const env = loadEnv();
