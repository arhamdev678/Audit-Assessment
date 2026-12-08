// Client-safe view model for the admin dashboard.
import type { LeadListItem } from "@/features/leads/leads.types";
import type { LeadStatus } from "@/generated/prisma/enums";

export type DashboardStats = {
  totalAudits: number;
  auditsLast7Days: number;
  totalLeads: number;
  newLeads: number;
  /** Every status present, zero-filled. */
  leadsByStatus: Record<LeadStatus, number>;
  /** Latest 5 leads. */
  recentLeads: LeadListItem[];
};
