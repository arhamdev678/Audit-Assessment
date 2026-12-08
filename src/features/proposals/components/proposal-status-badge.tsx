import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { ProposalStatus } from "@/features/proposals/proposals.types";

const PROPOSAL_STATUS_META = {
  DRAFT: { label: "Draft", tone: "neutral" },
  SENT: { label: "Sent", tone: "success" },
} as const satisfies Record<ProposalStatus, { label: string; tone: BadgeTone }>;

export function ProposalStatusBadge({ status }: { status: ProposalStatus }) {
  const meta = PROPOSAL_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
