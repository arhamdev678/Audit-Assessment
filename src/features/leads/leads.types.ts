// Client-safe view models for leads.
import type { AuditView } from "@/features/audit/audit.types";
import type { AuditStatus, LeadStatus, ProposalStatus, Role } from "@/generated/prisma/enums";

export type { LeadStatus };

export const LEAD_STATUS_ORDER = ["NEW", "CONTACTED", "PROPOSAL_SENT", "WON", "CLOSED"] as const;

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  PROPOSAL_SENT: "Proposal sent",
  WON: "Won",
  CLOSED: "Closed",
};

export type TeamMember = { id: string; name: string; role: Role };

export type LeadListItem = {
  id: string;
  name: string | null;
  email: string;
  businessName: string | null;
  status: LeadStatus;
  createdAt: string;
  auditId: string | null;
  auditUrl: string | null;
  auditStatus: AuditStatus | null;
  /** Mobile performance score of the linked audit, if measured. */
  mobilePerformance: number | null;
  assignedTo: { id: string; name: string } | null;
};

export type LeadNoteView = {
  id: string;
  body: string;
  createdAt: string;
  /** null = author account was removed → show "Former team member". */
  author: { id: string; name: string } | null;
};

export type LeadDetail = LeadListItem & {
  message: string | null;
  consentAt: string;
  statusChangedAt: string;
  notes: LeadNoteView[];
  proposals: { id: string; title: string; status: ProposalStatus; updatedAt: string }[];
  audit: AuditView | null;
};

/** Returned by POST /api/leads. */
export type CreateLeadResult = { leadId: string };
