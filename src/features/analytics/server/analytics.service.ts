import "server-only";
import { io } from "next/cache";
import type { DashboardStats } from "@/features/analytics/analytics.types";
import { countDashboardTotals } from "@/features/analytics/server/analytics.repository";
import type { LeadStatus } from "@/features/leads/leads.types";
import { listLeads } from "@/features/leads/server/leads.service";

const RECENT_WINDOW_DAYS = 7;
const RECENT_LEADS_COUNT = 5;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Every status present (zero-filled), so charts never miss a bar. */
function zeroFillLeadStatuses(
  groups: readonly { status: LeadStatus; count: number }[],
): Record<LeadStatus, number> {
  const counts: Record<LeadStatus, number> = {
    NEW: 0,
    CONTACTED: 0,
    PROPOSAL_SENT: 0,
    WON: 0,
    CLOSED: 0,
  };
  for (const group of groups) counts[group.status] = group.count;
  return counts;
}

/** Counters and the latest leads for the admin dashboard. */
export async function getDashboardStats(): Promise<DashboardStats> {
  await io(); // "last 7 days" must be computed per request, not frozen into a prerendered shell
  const since = new Date(Date.now() - RECENT_WINDOW_DAYS * MS_PER_DAY);
  const [counts, recent] = await Promise.all([
    countDashboardTotals(since),
    listLeads({ page: 1, pageSize: RECENT_LEADS_COUNT }),
  ]);
  const leadsByStatus = zeroFillLeadStatuses(counts.leadsByStatus);

  return {
    totalAudits: counts.totalAudits,
    auditsLast7Days: counts.auditsSince,
    totalLeads: counts.totalLeads,
    newLeads: leadsByStatus.NEW,
    leadsByStatus,
    recentLeads: recent.items,
  };
}
