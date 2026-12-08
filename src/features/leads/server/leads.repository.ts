import "server-only";
import type { LeadStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

/** Exactly the columns a lead row in the admin list needs. */
export const LEAD_LIST_SELECT = {
  id: true,
  name: true,
  email: true,
  businessName: true,
  status: true,
  createdAt: true,
  auditId: true,
  audit: {
    select: {
      url: true,
      status: true,
      results: { where: { device: "MOBILE" }, select: { performanceScore: true }, take: 1 },
    },
  },
  assignedTo: { select: { id: true, name: true } },
} as const satisfies Prisma.LeadSelect;

export type LeadListRow = Prisma.LeadGetPayload<{ select: typeof LEAD_LIST_SELECT }>;

const LEAD_NOTE_SELECT = {
  id: true,
  body: true,
  createdAt: true,
  author: { select: { id: true, name: true } },
} as const satisfies Prisma.LeadNoteSelect;

export type LeadNoteRow = Prisma.LeadNoteGetPayload<{ select: typeof LEAD_NOTE_SELECT }>;

const LEAD_DETAIL_SELECT = {
  ...LEAD_LIST_SELECT,
  message: true,
  consentAt: true,
  statusChangedAt: true,
  notes: { select: LEAD_NOTE_SELECT, orderBy: { createdAt: "desc" } },
  proposals: {
    select: { id: true, title: true, status: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  },
} as const satisfies Prisma.LeadSelect;

export type LeadDetailRow = Prisma.LeadGetPayload<{ select: typeof LEAD_DETAIL_SELECT }>;

export type NewLeadData = {
  auditId: string;
  email: string;
  name: string | null;
  businessName: string | null;
  message: string | null;
  consentAt: Date;
};

export async function auditExists(auditId: string): Promise<boolean> {
  const audit = await prisma.audit.findUnique({ where: { id: auditId }, select: { id: true } });
  return audit !== null;
}

export async function insertLead(data: NewLeadData): Promise<string> {
  const lead = await prisma.lead.create({ data, select: { id: true } });
  return lead.id;
}

export type LeadSearch = {
  status?: LeadStatus;
  q?: string;
  skip: number;
  take: number;
};

function buildLeadWhere(search: Pick<LeadSearch, "status" | "q">): Prisma.LeadWhereInput {
  const contains = search.q ? { contains: search.q, mode: "insensitive" as const } : undefined;
  return {
    ...(search.status && { status: search.status }),
    ...(contains && {
      OR: [
        { name: contains },
        { email: contains },
        { businessName: contains },
        { audit: { is: { url: contains } } },
      ],
    }),
  };
}

/** One page of leads (newest first) plus the total count for the same filter. */
export async function findLeadPage(
  search: LeadSearch,
): Promise<{ rows: LeadListRow[]; total: number }> {
  const where = buildLeadWhere(search);
  const [rows, total] = await prisma.$transaction([
    prisma.lead.findMany({
      where,
      select: LEAD_LIST_SELECT,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: search.skip,
      take: search.take,
    }),
    prisma.lead.count({ where }),
  ]);
  return { rows, total };
}

export function findLeadDetail(leadId: string): Promise<LeadDetailRow | null> {
  return prisma.lead.findUnique({ where: { id: leadId }, select: LEAD_DETAIL_SELECT });
}

export function findLeadState(leadId: string) {
  return prisma.lead.findUnique({ where: { id: leadId }, select: { id: true, status: true } });
}

export type LeadChanges = {
  status?: LeadStatus;
  statusChangedAt?: Date;
  assignedToId?: string | null;
};

export function updateLeadRecord(leadId: string, changes: LeadChanges): Promise<LeadListRow> {
  return prisma.lead.update({ where: { id: leadId }, data: changes, select: LEAD_LIST_SELECT });
}

export function insertNote(input: {
  leadId: string;
  authorId: string;
  body: string;
}): Promise<LeadNoteRow> {
  return prisma.leadNote.create({ data: input, select: LEAD_NOTE_SELECT });
}
