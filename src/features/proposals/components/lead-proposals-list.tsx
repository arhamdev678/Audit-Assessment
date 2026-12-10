import { FileText } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { ProposalStatusBadge } from "@/features/proposals/components/proposal-status-badge";
import type { ProposalStatus } from "@/features/proposals/proposals.types";
import { formatDate } from "@/lib/format";

type LeadProposal = { id: string; title: string; status: ProposalStatus; updatedAt: string };

export function LeadProposalsList({ proposals }: { proposals: LeadProposal[] }) {
  if (proposals.length === 0) {
    return (
      <EmptyState
        as="h3"
        icon={<FileText className="size-6" />}
        title="No proposals yet"
        description="Pick findings below to start a proposal draft."
      />
    );
  }
  return (
    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
      {proposals.map((proposal) => (
        <li
          key={proposal.id}
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
        >
          <div className="min-w-0">
            <Link
              href={`/admin/proposals/${proposal.id}`}
              className="font-medium text-slate-900 underline-offset-2 hover:text-brand-gold-dark hover:underline"
            >
              {proposal.title}
            </Link>
            <p className="text-xs text-slate-600">Updated {formatDate(proposal.updatedAt)}</p>
          </div>
          <ProposalStatusBadge status={proposal.status} />
        </li>
      ))}
    </ul>
  );
}
