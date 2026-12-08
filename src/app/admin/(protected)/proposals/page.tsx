import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/feedback/table-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { ProposalsTable } from "@/features/proposals/components/proposals-table";
import { listProposals } from "@/features/proposals/server/proposals.service";

export const metadata: Metadata = { title: "Proposals — NEXORA AI" };

export default function ProposalsPage() {
  return (
    <>
      <PageHeader title="Proposals" description="Drafts and sent proposals, newest first." />
      <Suspense fallback={<TableSkeleton label="Loading proposals…" />}>
        <ProposalsData />
      </Suspense>
    </>
  );
}

async function ProposalsData() {
  const proposals = await listProposals();
  return <ProposalsTable proposals={proposals} />;
}
