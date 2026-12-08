import { Badge, type BadgeTone } from "@/components/ui/badge";
import { LEAD_STATUS_LABELS, type LeadStatus } from "@/features/leads/leads.types";

export const LEAD_STATUS_TONES = {
  NEW: "info",
  CONTACTED: "brand",
  PROPOSAL_SENT: "warning",
  WON: "success",
  CLOSED: "neutral",
} as const satisfies Record<LeadStatus, BadgeTone>;

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return <Badge tone={LEAD_STATUS_TONES[status]}>{LEAD_STATUS_LABELS[status]}</Badge>;
}
