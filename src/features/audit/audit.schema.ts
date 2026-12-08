// Client-safe Zod schemas for audits. Shared by the landing form (client) and API (server).
import { z } from "zod";
import { MAX_URL_LENGTH_CLIENT } from "@/features/audit/audit.constants";

/** Optional contact details given with the audit. Present only if the visitor wants follow-up. */
export const auditContactSchema = z.object({
  name: z.string().trim().max(120).optional(),
  email: z.email("Please enter a valid email address.").trim().max(254),
  businessName: z.string().trim().max(160).optional(),
  consent: z.literal(true, "Please confirm we may contact you about this audit."),
});

/** POST /api/audits body. Deep URL checks (SSRF, DNS) happen on the server in url-guard. */
export const createAuditSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Please enter a website address.")
    .max(MAX_URL_LENGTH_CLIENT, "That address is too long."),
  contact: auditContactSchema.optional(),
});

export type CreateAuditInput = z.infer<typeof createAuditSchema>;
export type AuditContactInput = z.infer<typeof auditContactSchema>;

export const findingCategorySchema = z.enum([
  "performance",
  "accessibility",
  "best-practices",
  "seo",
]);
export const severitySchema = z.enum(["HIGH", "MEDIUM", "LOW", "INFO"]);

/**
 * One normalised Lighthouse audit that did not fully pass. Stored in AuditResult.findings (JSONB)
 * and read back through this schema. `id` is the Lighthouse audit id (e.g. "render-blocking-resources").
 */
export const findingSchema = z.object({
  id: z.string().min(1),
  category: findingCategorySchema,
  title: z.string(),
  /** Plain-text explanation (markdown links stripped). */
  description: z.string(),
  severity: severitySchema,
  /** Lighthouse display value, e.g. "Potential savings of 1.2 s". */
  displayValue: z.string().nullable(),
  /** Lighthouse audit score 0–1, null when the audit is informative only. */
  score: z.number().min(0).max(1).nullable(),
});

export const findingsSchema = z.array(findingSchema);

export const auditListFiltersSchema = z.object({
  q: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type AuditListFilters = z.infer<typeof auditListFiltersSchema>;
