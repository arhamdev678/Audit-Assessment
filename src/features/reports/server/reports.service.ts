import "server-only";
import type { ProposalView } from "@/features/proposals/proposals.types";
import type { PdfFile } from "@/features/reports/reports.types";

// CONTRACT STUB — owned by the visitor-backend agent. Keep these exact signatures.

/**
 * Branded audit report PDF (URL, date, scores per device, key findings, AI recommendations
 * labelled as AI, source attribution, "results may change over time").
 * @throws AppError NOT_FOUND
 */
export async function renderAuditReport(auditId: string): Promise<PdfFile> {
  void auditId;
  throw new Error("Not implemented: renderAuditReport");
}

/** Branded proposal PDF. Every price and timeline is labelled "Estimate". */
export async function renderProposalReport(proposal: ProposalView): Promise<PdfFile> {
  void proposal;
  throw new Error("Not implemented: renderProposalReport");
}
