import Link from "next/link";
import { ScoreBadge } from "@/components/ui/score-badge";
import { Table, TableHead, Td, Th, Tr } from "@/components/ui/table";
import { SCORE_BANDS } from "@/features/audit/audit.constants";
import { LeadStatusBadge } from "@/features/leads/components/lead-status-badge";
import type { LeadListItem } from "@/features/leads/leads.types";
import { formatDate } from "@/lib/format";

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

type LeadsTableProps = { leads: LeadListItem[]; caption?: string };

export function LeadsTable({ leads, caption = "Leads" }: LeadsTableProps) {
  return (
    <Table caption={caption}>
      <TableHead>
        <tr>
          <Th>Lead</Th>
          <Th>Status</Th>
          <Th>Audited website</Th>
          <Th>Mobile performance</Th>
          <Th>Assigned to</Th>
          <Th>Received</Th>
        </tr>
      </TableHead>
      <tbody>
        {leads.map((lead) => (
          <Tr key={lead.id}>
            <Td>
              <Link
                href={`/admin/leads/${lead.id}`}
                className="font-medium text-slate-900 underline-offset-2 hover:text-brand-teal-dark hover:underline"
              >
                {lead.name ?? lead.email}
              </Link>
              {lead.name ? <p className="text-xs text-slate-600">{lead.email}</p> : null}
              {lead.businessName ? (
                <p className="text-xs text-slate-600">{lead.businessName}</p>
              ) : null}
            </Td>
            <Td>
              <LeadStatusBadge status={lead.status} />
            </Td>
            <Td>
              {lead.auditId && lead.auditUrl ? (
                <Link
                  href={`/audit/${lead.auditId}`}
                  className="text-brand-teal-dark underline underline-offset-2"
                  title={lead.auditUrl}
                >
                  {hostnameOf(lead.auditUrl)}
                </Link>
              ) : (
                <span className="text-slate-600">No audit</span>
              )}
            </Td>
            <Td>
              <ScoreBadge score={lead.mobilePerformance} bands={SCORE_BANDS} />
            </Td>
            <Td>{lead.assignedTo?.name ?? <span className="text-slate-600">Unassigned</span>}</Td>
            <Td className="whitespace-nowrap">
              <time dateTime={lead.createdAt}>{formatDate(lead.createdAt)}</time>
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
