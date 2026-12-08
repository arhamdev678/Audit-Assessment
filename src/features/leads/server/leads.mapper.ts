import "server-only";
import type { LeadListItem, LeadNoteView } from "@/features/leads/leads.types";
import type { LeadListRow, LeadNoteRow } from "@/features/leads/server/leads.repository";

// Repository rows → client-safe view models (dates as ISO strings, flat audit fields).

export function toLeadListItem(row: LeadListRow): LeadListItem {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    businessName: row.businessName,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    auditId: row.auditId,
    auditUrl: row.audit?.url ?? null,
    auditStatus: row.audit?.status ?? null,
    // null when there is no audit or mobile was not measured; never a made-up 0.
    mobilePerformance: row.audit?.results[0]?.performanceScore ?? null,
    assignedTo: row.assignedTo,
  };
}

export function toLeadNoteView(row: LeadNoteRow): LeadNoteView {
  return {
    id: row.id,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    author: row.author,
  };
}
