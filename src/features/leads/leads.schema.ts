// Client-safe Zod schemas for leads (public follow-up form + admin lead management).
import { z } from "zod";
import { LeadStatus } from "@/generated/prisma/enums";

export const leadStatusSchema = z.enum(LeadStatus);

/** `[id]` route segment of /api/admin/leads/[id]. */
export const leadIdSchema = z.string().trim().min(1).max(40);

/** POST /api/leads — the public "Request follow-up" form on the results page. */
export const createLeadSchema = z.object({
  auditId: z.string().min(1).max(40),
  name: z.string().trim().max(120).optional(),
  email: z.email("Please enter a valid email address.").trim().max(254),
  businessName: z.string().trim().max(160).optional(),
  message: z.string().trim().max(2000).optional(),
  consent: z.literal(true, "Please confirm we may contact you about this audit."),
});

/** PATCH /api/admin/leads/[id]. Assigning (assignedToId) is ADMIN-only, enforced in the service. */
export const updateLeadSchema = z
  .object({
    status: leadStatusSchema.optional(),
    assignedToId: z.string().min(1).max(40).nullable().optional(),
  })
  .refine((value) => value.status !== undefined || value.assignedToId !== undefined, {
    message: "Nothing to update.",
  });

/** POST /api/admin/leads/[id]/notes */
export const createNoteSchema = z.object({
  body: z.string().trim().min(1, "Write a note first.").max(5000),
});

/** GET /api/admin/leads query string. */
export const leadFiltersSchema = z.object({
  status: leadStatusSchema.optional(),
  q: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type LeadFilters = z.infer<typeof leadFiltersSchema>;
