import { FileText } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Table, TableHead, Td, Th, Tr } from "@/components/ui/table";
import { ATTRIBUTION } from "@/config/site";
import { ProposalStatusBadge } from "@/features/proposals/components/proposal-status-badge";
import type { ProposalListItem } from "@/features/proposals/proposals.types";
import { formatDate, formatMoney } from "@/lib/format";

export function ProposalsTable({ proposals }: { proposals: ProposalListItem[] }) {
  if (proposals.length === 0) {
    return (
      <EmptyState
        icon={<FileText className="size-6" />}
        title="No proposals yet"
        description="Open a lead, pick the findings to address and create a draft."
        action={
          <Link href="/admin/leads" className={buttonClasses()}>
            Go to leads
          </Link>
        }
      />
    );
  }
  return (
    <div className="space-y-3">
      <Table caption="Proposals">
        <TableHead>
          <tr>
            <Th>Proposal</Th>
            <Th>Client</Th>
            <Th>Status</Th>
            <Th>Estimated total</Th>
            <Th>Updated</Th>
          </tr>
        </TableHead>
        <tbody>
          {proposals.map((proposal) => (
            <Tr key={proposal.id}>
              <Td>
                <Link
                  href={`/admin/proposals/${proposal.id}`}
                  className="font-medium text-slate-900 underline-offset-2 hover:text-brand-teal-dark hover:underline"
                >
                  {proposal.title}
                </Link>
              </Td>
              <Td>
                <p className="text-slate-900">
                  {proposal.lead.businessName ?? proposal.lead.name ?? proposal.lead.email}
                </p>
                {proposal.lead.businessName || proposal.lead.name ? (
                  <p className="text-xs text-slate-600">{proposal.lead.email}</p>
                ) : null}
              </Td>
              <Td>
                <ProposalStatusBadge status={proposal.status} />
              </Td>
              <Td className="whitespace-nowrap">
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatMoney(proposal.totalCents, proposal.currency)}
                </span>{" "}
                <Badge tone="warning">Estimate</Badge>
              </Td>
              <Td className="whitespace-nowrap">
                <time dateTime={proposal.updatedAt}>{formatDate(proposal.updatedAt)}</time>
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
      <p className="text-xs text-slate-600">{ATTRIBUTION.estimates}</p>
    </div>
  );
}
