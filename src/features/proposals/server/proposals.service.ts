import "server-only";
import type { Session } from "@/features/auth/auth.types";
import type {
  CreateProposalInput,
  UpdateProposalInput,
} from "@/features/proposals/proposals.schema";
import type { ProposalListItem, ProposalView } from "@/features/proposals/proposals.types";

// CONTRACT STUB — owned by the admin-backend agent. Keep these exact signatures.

/**
 * Creates a DRAFT from a lead + selected findings (snapshotted), pre-filling title, objectives
 * and suggested service lines from the findings. @throws AppError NOT_FOUND | VALIDATION_ERROR
 */
export async function createProposalDraft(
  input: CreateProposalInput,
  session: Session,
): Promise<{ id: string }> {
  void input;
  void session;
  throw new Error("Not implemented: createProposalDraft");
}

/** null when the proposal does not exist. */
export async function getProposalView(proposalId: string): Promise<ProposalView | null> {
  void proposalId;
  throw new Error("Not implemented: getProposalView");
}

/** Optionally filtered by lead. Newest first. */
export async function listProposals(
  filters: { leadId?: string } = {},
): Promise<ProposalListItem[]> {
  void filters;
  throw new Error("Not implemented: listProposals");
}

/** Full replace of editable fields + items in one transaction. @throws NOT_FOUND | CONFLICT */
export async function updateProposal(
  proposalId: string,
  input: UpdateProposalInput,
  session: Session,
): Promise<ProposalView> {
  void proposalId;
  void input;
  void session;
  throw new Error("Not implemented: updateProposal");
}

/** Marks SENT and moves the lead to PROPOSAL_SENT in one transaction. @throws NOT_FOUND */
export async function markProposalSent(
  proposalId: string,
  session: Session,
): Promise<ProposalView> {
  void proposalId;
  void session;
  throw new Error("Not implemented: markProposalSent");
}
