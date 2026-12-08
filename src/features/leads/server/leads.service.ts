import "server-only";
import type { AuditContactInput } from "@/features/audit/audit.schema";
import type { Session } from "@/features/auth/auth.types";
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
import type { Paginated } from "@/lib/api-types";

// CONTRACT STUB — owned by the admin-backend agent. Keep these exact signatures.

/** Public follow-up request from the results page. @throws AppError NOT_FOUND (unknown audit) */
export async function createLead(input: CreateLeadInput): Promise<CreateLeadResult> {
  void input;
  throw new Error("Not implemented: createLead");
}

/** Called by audit.service when contact details were sent with the audit. Returns the lead id. */
export async function createLeadFromAudit(
  auditId: string,
  contact: AuditContactInput,
): Promise<string> {
  void auditId;
  void contact;
  throw new Error("Not implemented: createLeadFromAudit");
}

export async function listLeads(filters: LeadFilters): Promise<Paginated<LeadListItem>> {
  void filters;
  throw new Error("Not implemented: listLeads");
}

/** null when the lead does not exist. */
export async function getLeadDetail(leadId: string): Promise<LeadDetail | null> {
  void leadId;
  throw new Error("Not implemented: getLeadDetail");
}

/** Status: ADMIN + MEMBER. Assignment: ADMIN only (FORBIDDEN otherwise). @throws NOT_FOUND | FORBIDDEN */
export async function updateLead(
  leadId: string,
  input: UpdateLeadInput,
  session: Session,
): Promise<LeadListItem> {
  void leadId;
  void input;
  void session;
  throw new Error("Not implemented: updateLead");
}

/** @throws AppError NOT_FOUND */
export async function addNote(
  leadId: string,
  input: CreateNoteInput,
  session: Session,
): Promise<LeadNoteView> {
  void leadId;
  void input;
  void session;
  throw new Error("Not implemented: addNote");
}
