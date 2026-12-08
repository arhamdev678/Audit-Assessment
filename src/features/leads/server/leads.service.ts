import "server-only";
import type { AuditContactInput } from "@/features/audit/audit.schema";
import type { AuditView } from "@/features/audit/audit.types";
import { findAuditView } from "@/features/audit/server/audit.service";
import type { Session } from "@/features/auth/auth.types";
import { findActiveTeamMember } from "@/features/auth/server/auth.service";
import type {
  CreateLeadInput,
  CreateNoteInput,
  LeadFilters,
  UpdateLeadInput,
} from "@/features/leads/leads.schema";
import type {
  CreateLeadResult,
  LeadDetail,
  LeadListItem,
  LeadNoteView,
} from "@/features/leads/leads.types";
import { planLeadUpdate } from "@/features/leads/server/lead-update";
import { toLeadListItem, toLeadNoteView } from "@/features/leads/server/leads.mapper";
import {
  auditExists,
  findLeadDetail,
  findLeadPage,
  findLeadState,
  insertLead,
  insertNote,
  updateLeadRecord,
} from "@/features/leads/server/leads.repository";
import type { Paginated } from "@/lib/api-types";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

type ContactDetails = {
  email: string;
  name?: string;
  businessName?: string;
  message?: string;
};

/** Optional text fields: an empty string means "not given" and is stored as null. */
function emptyToNull(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function saveLead(auditId: string, contact: ContactDetails): Promise<string> {
  return insertLead({
    auditId,
    email: contact.email.trim().toLowerCase(),
    name: emptyToNull(contact.name),
    businessName: emptyToNull(contact.businessName),
    message: emptyToNull(contact.message),
    // The schemas only accept `consent: true`, so reaching this line means consent was given now.
    consentAt: new Date(),
  });
}

/** Public follow-up request from the results page. @throws AppError NOT_FOUND (unknown audit) */
export async function createLead(input: CreateLeadInput): Promise<CreateLeadResult> {
  if (!(await auditExists(input.auditId))) throw new AppError("NOT_FOUND");
  const leadId = await saveLead(input.auditId, input);
  logger.info("lead.created", { leadId, auditId: input.auditId });
  return { leadId };
}

/** Called by audit.service when contact details were sent with the audit. Returns the lead id. */
export async function createLeadFromAudit(
  auditId: string,
  contact: AuditContactInput,
): Promise<string> {
  const leadId = await saveLead(auditId, contact);
  logger.info("lead.created", { leadId, auditId, source: "audit_form" });
  return leadId;
}

/** Admin list: newest first, optional status filter and free-text search. */
export async function listLeads(filters: LeadFilters): Promise<Paginated<LeadListItem>> {
  const { page, pageSize } = filters;
  const { rows, total } = await findLeadPage({
    status: filters.status,
    q: filters.q || undefined,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
  return {
    items: rows.map(toLeadListItem),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * The audit is optional context on the lead page: if it cannot be loaded, the lead (contact,
 * notes, status) must still be shown, so the failure is logged and the audit is left out.
 */
async function loadLeadAudit(leadId: string, auditId: string | null): Promise<AuditView | null> {
  if (!auditId) return null;
  try {
    return await findAuditView(auditId);
  } catch (error) {
    logger.warn("lead.audit_view_failed", { leadId, auditId, error });
    return null;
  }
}

/** null when the lead does not exist. */
export async function getLeadDetail(leadId: string): Promise<LeadDetail | null> {
  const row = await findLeadDetail(leadId);
  if (!row) return null;

  return {
    ...toLeadListItem(row),
    message: row.message,
    consentAt: row.consentAt.toISOString(),
    statusChangedAt: row.statusChangedAt.toISOString(),
    notes: row.notes.map(toLeadNoteView),
    proposals: row.proposals.map((proposal) => ({
      ...proposal,
      updatedAt: proposal.updatedAt.toISOString(),
    })),
    audit: await loadLeadAudit(row.id, row.auditId),
  };
}

/**
 * Status: ADMIN + MEMBER. Assignment: ADMIN only (FORBIDDEN otherwise).
 * The assignee must be an active team member.
 * @throws NOT_FOUND | FORBIDDEN | VALIDATION_ERROR
 */
export async function updateLead(
  leadId: string,
  input: UpdateLeadInput,
  session: Session,
): Promise<LeadListItem> {
  const lead = await findLeadState(leadId);
  if (!lead) throw new AppError("NOT_FOUND");

  const changes = planLeadUpdate(lead.status, input, { role: session.role, now: new Date() });

  if (changes.assignedToId) {
    const assignee = await findActiveTeamMember(changes.assignedToId);
    if (!assignee) {
      throw new AppError("VALIDATION_ERROR", undefined, {
        fieldErrors: { assignedToId: ["Choose an active team member."] },
      });
    }
  }

  const row = await updateLeadRecord(leadId, changes);
  logger.info("lead.updated", {
    leadId,
    userId: session.userId,
    fields: Object.keys(changes),
  });
  return toLeadListItem(row);
}

/** @throws AppError NOT_FOUND */
export async function addNote(
  leadId: string,
  input: CreateNoteInput,
  session: Session,
): Promise<LeadNoteView> {
  const lead = await findLeadState(leadId);
  if (!lead) throw new AppError("NOT_FOUND");

  const note = await insertNote({ leadId, authorId: session.userId, body: input.body.trim() });
  logger.info("lead.note_added", { leadId, noteId: note.id, userId: session.userId });
  return toLeadNoteView(note);
}
