import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuditReport } from "@/features/audit/components/audit-report";
import { AuditResultsSkeleton } from "@/features/audit/components/audit-results-skeleton";
import {
  buildFindingTitleMap,
  hasMeasuredData,
} from "@/features/audit/components/audit-view-utils";
import { findAuditView } from "@/features/audit/server/audit.service";
import { FollowUpForm } from "@/features/leads/components/follow-up-form";
import { AiRecommendations } from "@/features/recommendations/components/ai-recommendations";
import { DownloadReportButton } from "@/features/reports/components/download-report-button";

export const metadata: Metadata = { title: "Your website audit — NEXORA AI" };

export default function AuditPage({ params, searchParams }: PageProps<"/audit/[id]">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense fallback={<AuditResultsSkeleton />}>
        <AuditResults params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AuditResults({ params, searchParams }: PageProps<"/audit/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const audit = await findAuditView(id);
  if (!audit) notFound();
  const isMeasured = hasMeasuredData(audit);

  return (
    <AuditReport
      audit={audit}
      actions={
        <DownloadReportButton
          auditId={audit.id}
          hostname={audit.hostname}
          hasMeasuredData={isMeasured}
        />
      }
      aiSection={
        <AiRecommendations
          auditId={audit.id}
          initialAi={audit.ai}
          findingTitles={buildFindingTitleMap(audit.results)}
          canGenerate={isMeasured}
        />
      }
      followUp={
        <FollowUpForm auditId={audit.id} isAlreadyRequested={query.followUp === "requested"} />
      }
    />
  );
}
