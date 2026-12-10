import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ProposalEditor } from "@/features/proposals/components/proposal-editor";
import { ProposalEditorSkeleton } from "@/features/proposals/components/proposal-editor-skeleton";
import { getProposalView } from "@/features/proposals/server/proposals.service";

export const metadata: Metadata = { title: "Proposal — NEXORA AI" };

export default function ProposalPage({ params }: PageProps<"/admin/proposals/[id]">) {
  return (
    <Suspense fallback={<ProposalEditorSkeleton />}>
      <ProposalData params={params} />
    </Suspense>
  );
}

async function ProposalData({ params }: Pick<PageProps<"/admin/proposals/[id]">, "params">) {
  const { id } = await params;
  const proposal = await getProposalView(id);
  if (!proposal) notFound();
  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            href="/admin/proposals"
            className="inline-flex items-center gap-1 font-medium text-brand-gold-dark hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            All proposals
          </Link>
        }
        title={<span className="break-words">{proposal.title}</span>}
        description="Edit the proposal, then save and download the PDF."
      />
      {/* Keyed by version: "Reload latest version" after a conflict remounts the editor with fresh data. */}
      <ProposalEditor key={proposal.updatedAt} proposal={proposal} />
    </>
  );
}
