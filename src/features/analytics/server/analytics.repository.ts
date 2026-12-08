import "server-only";
import type { LeadStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

export type DashboardCounts = {
  totalAudits: number;
  auditsSince: number;
  totalLeads: number;
  leadsByStatus: { status: LeadStatus; count: number }[];
};

/** All dashboard counters in one round trip. */
export async function countDashboardTotals(since: Date): Promise<DashboardCounts> {
  const [totalAudits, auditsSince, totalLeads, grouped] = await prisma.$transaction([
    prisma.audit.count(),
    prisma.audit.count({ where: { createdAt: { gte: since } } }),
    prisma.lead.count(),
    prisma.lead.groupBy({ by: ["status"], orderBy: { status: "asc" }, _count: { _all: true } }),
  ]);
  return {
    totalAudits,
    auditsSince,
    totalLeads,
    leadsByStatus: grouped.map((group) => ({
      status: group.status,
      count: typeof group._count === "object" ? (group._count._all ?? 0) : 0,
    })),
  };
}
