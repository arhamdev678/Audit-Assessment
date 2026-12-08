import "server-only";
import type { LeadStatus, Prisma } from "@/generated/prisma/client";
import type { ProposalItemInput } from "@/features/proposals/proposals.schema";
import { prisma } from "@/lib/db";

const LEAD_CONTACT_SELECT = {
  id: true,
  name: true,
  email: true,
  businessName: true,
} as const satisfies Prisma.LeadSelect;

const PROPOSAL_VIEW_SELECT = {
  id: true,
  status: true,
  title: true,
  summary: true,
  objectives: true,
  selectedFindings: true,
  timelineEstimate: true,
  currency: true,
  assumptions: true,
  validUntil: true,
  sentAt: true,
  createdAt: true,
  updatedAt: true,
  items: {
    select: {
      id: true,
      position: true,
      service: true,
      description: true,
      deliverables: true,
      estimatedWeeks: true,
      priceCents: true,
    },
    orderBy: { position: "asc" },
  },
  lead: { select: LEAD_CONTACT_SELECT },
  audit: { select: { id: true, url: true, createdAt: true } },
  createdBy: { select: { id: true, name: true } },
} as const satisfies Prisma.ProposalSelect;

export type ProposalViewRow = Prisma.ProposalGetPayload<{ select: typeof PROPOSAL_VIEW_SELECT }>;

const PROPOSAL_LIST_SELECT = {
  id: true,
  title: true,
  status: true,
  updatedAt: true,
  currency: true,
  items: { select: { priceCents: true } },
  lead: { select: LEAD_CONTACT_SELECT },
} as const satisfies Prisma.ProposalSelect;

export type ProposalListRow = Prisma.ProposalGetPayload<{ select: typeof PROPOSAL_LIST_SELECT }>;

/** Editable proposal fields as stored (validUntil already converted to a Date). */
export type ProposalContent = {
  title: string;
  summary: string | null;
  objectives: string[];
  selectedFindings: Prisma.InputJsonValue;
  timelineEstimate: string | null;
  currency: string;
  assumptions: string | null;
  validUntil: Date | null;
};

function toItemRows(items: readonly ProposalItemInput[]) {
  return items.map((item, index) => ({ ...item, position: index }));
}

export function findLeadForProposal(leadId: string) {
  return prisma.lead.findUnique({
    where: { id: leadId },
    select: { id: true, businessName: true, auditId: true },
  });
}

/** Proposal + its items in one nested write (Prisma runs it as a single transaction). */
export async function insertProposal(input: {
  leadId: string;
  auditId: string | null;
  createdById: string;
  content: ProposalContent;
  items: readonly ProposalItemInput[];
}): Promise<string> {
  const proposal = await prisma.proposal.create({
    data: {
      ...input.content,
      leadId: input.leadId,
      auditId: input.auditId,
      createdById: input.createdById,
      items: { create: toItemRows(input.items) },
    },
    select: { id: true },
  });
  return proposal.id;
}

export function findProposalView(proposalId: string): Promise<ProposalViewRow | null> {
  return prisma.proposal.findUnique({ where: { id: proposalId }, select: PROPOSAL_VIEW_SELECT });
}

export function findProposalList(leadId?: string): Promise<ProposalListRow[]> {
  return prisma.proposal.findMany({
    where: leadId ? { leadId } : undefined,
    select: PROPOSAL_LIST_SELECT,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

export function findProposalVersion(proposalId: string) {
  return prisma.proposal.findUnique({
    where: { id: proposalId },
    select: { id: true, updatedAt: true },
  });
}

/**
 * Replaces the editable fields and all items in one transaction, but only if `updatedAt`
 * still equals `expectedUpdatedAt` (compare-and-swap). Returns false when another save won.
 */
export function updateProposalIfUnchanged(input: {
  proposalId: string;
  expectedUpdatedAt: Date;
  content: ProposalContent;
  items: readonly ProposalItemInput[];
}): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.proposal.updateMany({
      where: { id: input.proposalId, updatedAt: input.expectedUpdatedAt },
      // Set explicitly so the version always moves forward, even for bulk updates.
      data: { ...input.content, updatedAt: new Date() },
    });
    if (count === 0) return false;

    await tx.proposalItem.deleteMany({ where: { proposalId: input.proposalId } });
    await tx.proposalItem.createMany({
      data: toItemRows(input.items).map((item) => ({ ...item, proposalId: input.proposalId })),
    });
    return true;
  });
}

/**
 * Marks the proposal SENT and moves its lead to PROPOSAL_SENT (only from `advanceLeadFrom`)
 * in one transaction. Returns false when the proposal does not exist.
 */
export function markProposalSentRecord(input: {
  proposalId: string;
  now: Date;
  advanceLeadFrom: readonly LeadStatus[];
}): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const proposal = await tx.proposal.findUnique({
      where: { id: input.proposalId },
      select: { leadId: true },
    });
    if (!proposal) return false;

    await tx.proposal.update({
      where: { id: input.proposalId },
      data: { status: "SENT", sentAt: input.now },
    });
    await tx.lead.updateMany({
      where: { id: proposal.leadId, status: { in: [...input.advanceLeadFrom] } },
      data: { status: "PROPOSAL_SENT", statusChangedAt: input.now },
    });
    return true;
  });
}
