// Client-safe view models for proposals. Prices and timelines are ALWAYS labelled as estimates.
import type { SelectedFinding } from "@/features/proposals/proposals.schema";
import type { ProposalStatus } from "@/generated/prisma/enums";

export type { ProposalStatus };

export type ProposalItemView = {
  id: string;
  position: number;
  service: string;
  description: string | null;
  deliverables: string[];
  estimatedWeeks: number | null;
  priceCents: number;
};

/** Everything the proposal editor and the proposal PDF need. */
export type ProposalView = {
  id: string;
  status: ProposalStatus;
  title: string;
  summary: string | null;
  objectives: string[];
  selectedFindings: SelectedFinding[];
  timelineEstimate: string | null;
  currency: string;
  assumptions: string | null;
  validUntil: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Sum of item prices (computed, never stored). */
  totalCents: number;
  items: ProposalItemView[];
  lead: { id: string; name: string | null; email: string; businessName: string | null };
  audit: { id: string; url: string; createdAt: string } | null;
  createdBy: { id: string; name: string } | null;
};

export type ProposalListItem = {
  id: string;
  title: string;
  status: ProposalStatus;
  updatedAt: string;
  totalCents: number;
  currency: string;
  lead: { id: string; name: string | null; email: string; businessName: string | null };
};
