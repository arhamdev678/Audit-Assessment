// Client-safe Zod schemas for the proposal builder.
import { z } from "zod";
import { severitySchema, findingCategorySchema } from "@/features/audit/audit.schema";
import { Device } from "@/generated/prisma/enums";

export const findingRefSchema = z.object({
  device: z.enum(Device),
  id: z.string().min(1).max(120),
});

/** Snapshot stored in Proposal.selectedFindings (JSONB) and read back through this schema. */
export const selectedFindingSchema = findingRefSchema.extend({
  title: z.string(),
  severity: severitySchema,
  category: findingCategorySchema,
});
export const selectedFindingsSchema = z.array(selectedFindingSchema);

/** `[id]` route segment of /api/admin/proposals/[id]. */
export const proposalIdSchema = z.string().trim().min(1).max(40);

/** GET /api/admin/proposals query string. */
export const proposalListFiltersSchema = z.object({
  leadId: z.string().trim().min(1).max(40).optional(),
});

/** POST /api/admin/proposals — create a draft from a lead and the findings the admin picked. */
export const createProposalSchema = z.object({
  leadId: z.string().min(1).max(40),
  findings: z.array(findingRefSchema).max(50).default([]),
});

export const proposalItemInputSchema = z.object({
  service: z.string().trim().min(1, "Name the service.").max(200),
  description: z.string().trim().max(2000).nullable().default(null),
  deliverables: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
  estimatedWeeks: z.number().int().min(1).max(104).nullable().default(null),
  /** Estimate in minor units (cents). */
  priceCents: z.number().int().min(0).max(100_000_000),
});

/**
 * PUT /api/admin/proposals/[id] — full replace of the editable fields.
 * `expectedUpdatedAt` = the updatedAt the editor loaded; mismatch → CONFLICT (someone else saved).
 */
export const updateProposalSchema = z.object({
  title: z.string().trim().min(1, "Give the proposal a title.").max(200),
  summary: z.string().trim().max(5000).nullable().default(null),
  objectives: z.array(z.string().trim().min(1).max(500)).max(20).default([]),
  selectedFindings: selectedFindingsSchema.max(50).default([]),
  timelineEstimate: z.string().trim().max(120).nullable().default(null),
  currency: z.string().trim().length(3).toUpperCase().default("USD"),
  assumptions: z.string().trim().max(5000).nullable().default(null),
  validUntil: z.iso.date().nullable().default(null),
  items: z.array(proposalItemInputSchema).max(30).default([]),
  expectedUpdatedAt: z.iso.datetime(),
});

export type FindingRef = z.infer<typeof findingRefSchema>;
export type SelectedFinding = z.infer<typeof selectedFindingSchema>;
export type CreateProposalInput = z.infer<typeof createProposalSchema>;
export type UpdateProposalInput = z.infer<typeof updateProposalSchema>;
export type ProposalItemInput = z.infer<typeof proposalItemInputSchema>;
export type ProposalListFilters = z.infer<typeof proposalListFiltersSchema>;
