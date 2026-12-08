import "server-only";
import { findAuditView } from "@/features/audit/server/audit.service";
import type { Session } from "@/features/auth/auth.types";
import {
  selectedFindingsSchema,
  type CreateProposalInput,
  type SelectedFinding,
  type UpdateProposalInput,
} from "@/features/proposals/proposals.schema";
import type { ProposalListItem, ProposalView } from "@/features/proposals/proposals.types";
import { buildProposalDraft, resolveFindingRefs } from "@/features/proposals/server/proposal-draft";
import {
  computeTotalCents,
  dateToIsoDate,
  isoDateToDate,
  isStaleUpdate,
  LEAD_STATUSES_ADVANCED_ON_SEND,
} from "@/features/proposals/server/proposal-rules";
import {
  findLeadForProposal,
  findProposalList,
  findProposalVersion,
  findProposalView,
  insertProposal,
  markProposalSentRecord,
  updateProposalIfUnchanged,
  type ProposalViewRow,
} from "@/features/proposals/server/proposals.repository";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

/** JSONB is read back through Zod; a bad shape is a server-side data problem, not user input. */
function parseSelectedFindings(proposalId: string, value: unknown): SelectedFinding[] {
  const parsed = selectedFindingsSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  logger.error("proposal.selected_findings_invalid", { proposalId, issues: parsed.error.issues });
  throw new AppError("INTERNAL");
}

function toProposalView(row: ProposalViewRow): ProposalView {
  return {
    id: row.id,
    status: row.status,
    title: row.title,
    summary: row.summary,
    objectives: row.objectives,
    selectedFindings: parseSelectedFindings(row.id, row.selectedFindings),
    timelineEstimate: row.timelineEstimate,
    currency: row.currency,
    assumptions: row.assumptions,
    // Date only (YYYY-MM-DD): what the editor's date field shows and sends back.
    validUntil: row.validUntil ? dateToIsoDate(row.validUntil) : null,
    sentAt: row.sentAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    totalCents: computeTotalCents(row.items),
    items: row.items,
    lead: row.lead,
    audit: row.audit
      ? { id: row.audit.id, url: row.audit.url, createdAt: row.audit.createdAt.toISOString() }
      : null,
    createdBy: row.createdBy,
  };
}

/**
 * Creates a DRAFT from a lead + selected findings (snapshotted), pre-filling title, objectives
 * and suggested service lines from the findings. @throws AppError NOT_FOUND | VALIDATION_ERROR
 */
export async function createProposalDraft(
  input: CreateProposalInput,
  session: Session,
): Promise<{ id: string }> {
  const lead = await findLeadForProposal(input.leadId);
  if (!lead) throw new AppError("NOT_FOUND");

  const audit = lead.auditId ? await findAuditView(lead.auditId) : null;
  const findings = resolveFindingRefs(input.findings, audit);
  if (input.findings.length > 0 && findings.length === 0) {
    throw new AppError("VALIDATION_ERROR", undefined, {
      fieldErrors: { findings: ["None of the selected findings belong to this lead's audit."] },
    });
  }

  const draft = buildProposalDraft(findings, {
    businessName: lead.businessName,
    audit: audit ? { hostname: audit.hostname, createdAt: audit.createdAt } : null,
    now: new Date(),
  });

  const id = await insertProposal({
    leadId: lead.id,
    auditId: audit?.id ?? null,
    createdById: session.userId,
    content: {
      title: draft.title,
      summary: draft.summary,
      objectives: draft.objectives,
      selectedFindings: findings,
      timelineEstimate: draft.timelineEstimate,
      currency: draft.currency,
      assumptions: draft.assumptions,
      validUntil: isoDateToDate(draft.validUntil),
    },
    items: draft.items,
  });

  logger.info("proposal.created", { proposalId: id, leadId: lead.id, userId: session.userId });
  return { id };
}

/** null when the proposal does not exist. */
export async function getProposalView(proposalId: string): Promise<ProposalView | null> {
  const row = await findProposalView(proposalId);
  return row ? toProposalView(row) : null;
}

/** Optionally filtered by lead. Newest first. */
export async function listProposals(
  filters: { leadId?: string } = {},
): Promise<ProposalListItem[]> {
  const rows = await findProposalList(filters.leadId);
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    status: row.status,
    updatedAt: row.updatedAt.toISOString(),
    totalCents: computeTotalCents(row.items),
    currency: row.currency,
    lead: row.lead,
  }));
}

async function requireProposalView(proposalId: string): Promise<ProposalView> {
  const view = await getProposalView(proposalId);
  if (!view) throw new AppError("NOT_FOUND");
  return view;
}

/** Full replace of editable fields + items in one transaction. @throws NOT_FOUND | CONFLICT */
export async function updateProposal(
  proposalId: string,
  input: UpdateProposalInput,
  session: Session,
): Promise<ProposalView> {
  const current = await findProposalVersion(proposalId);
  if (!current) throw new AppError("NOT_FOUND");
  if (isStaleUpdate(current.updatedAt, input.expectedUpdatedAt)) throw new AppError("CONFLICT");

  const isSaved = await updateProposalIfUnchanged({
    proposalId,
    expectedUpdatedAt: current.updatedAt,
    content: {
      title: input.title,
      summary: input.summary,
      objectives: input.objectives,
      selectedFindings: input.selectedFindings,
      timelineEstimate: input.timelineEstimate,
      currency: input.currency,
      assumptions: input.assumptions,
      validUntil: input.validUntil ? isoDateToDate(input.validUntil) : null,
    },
    items: input.items,
  });
  // Another save landed between the check above and the write.
  if (!isSaved) throw new AppError("CONFLICT");

  logger.info("proposal.updated", { proposalId, userId: session.userId });
  return requireProposalView(proposalId);
}

/** Marks SENT and moves the lead to PROPOSAL_SENT in one transaction. @throws NOT_FOUND */
export async function markProposalSent(
  proposalId: string,
  session: Session,
): Promise<ProposalView> {
  const isMarked = await markProposalSentRecord({
    proposalId,
    now: new Date(),
    advanceLeadFrom: LEAD_STATUSES_ADVANCED_ON_SEND,
  });
  if (!isMarked) throw new AppError("NOT_FOUND");

  logger.info("proposal.sent", { proposalId, userId: session.userId });
  return requireProposalView(proposalId);
}
