import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { findAuditView } from "@/features/audit/server/audit.service";
import type { ProposalView } from "@/features/proposals/proposals.types";
import type { PdfFile } from "@/features/reports/reports.types";
import { auditReportDocument } from "@/features/reports/server/pdf/audit-report";
import { proposalReportDocument } from "@/features/reports/server/pdf/proposal-report";
import {
  auditReportFilename,
  proposalReportFilename,
} from "@/features/reports/server/report-filename";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

/**
 * Branded audit report PDF (URL, date, scores per device, key findings, AI recommendations
 * labelled as AI, source attribution, "results may change over time").
 * @throws AppError NOT_FOUND
 */
export async function renderAuditReport(auditId: string): Promise<PdfFile> {
  const audit = await findAuditView(auditId);
  if (!audit) throw new AppError("NOT_FOUND");

  const startedAt = Date.now();
  const bytes = await renderToBuffer(auditReportDocument(audit));
  logger.info("report.audit_rendered", { auditId, durationMs: Date.now() - startedAt });

  return { filename: auditReportFilename(audit.hostname, audit.createdAt), bytes };
}

/** Branded proposal PDF. Every price and timeline is labelled "Estimate". */
export async function renderProposalReport(proposal: ProposalView): Promise<PdfFile> {
  const startedAt = Date.now();
  const bytes = await renderToBuffer(proposalReportDocument(proposal));
  logger.info("report.proposal_rendered", {
    proposalId: proposal.id,
    durationMs: Date.now() - startedAt,
  });

  return {
    filename: proposalReportFilename(proposal.title, proposal.sentAt ?? proposal.updatedAt),
    bytes,
  };
}
