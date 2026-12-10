import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { ScoreBadge } from "@/components/ui/score-badge";
import { SearchForm } from "@/components/ui/search-form";
import { Table, TableHead, Td, Th, Tr } from "@/components/ui/table";
import { SCORE_BANDS } from "@/features/audit/audit.constants";
import type { AuditListFilters } from "@/features/audit/audit.schema";
import type { AuditListItem } from "@/features/audit/audit.types";
import { AuditStatusBadge, StepStatusBadge } from "@/features/audit/components/audit-status-badge";
import type { Paginated } from "@/lib/api-types";
import { formatDateTime } from "@/lib/format";
import { buildHref, pluralize } from "@/lib/utils";

const AUDITS_PATH = "/admin/audits";

type AuditsListViewProps = { result: Paginated<AuditListItem>; filters: AuditListFilters };

export function AuditsListView({ result, filters }: AuditsListViewProps) {
  const firstItem = (result.page - 1) * result.pageSize + 1;
  const lastItem = firstItem + result.items.length - 1;

  return (
    <div className="space-y-5">
      <SearchForm
        action={AUDITS_PATH}
        id="audit-search"
        label="Search audits by website"
        placeholder="Search by website address"
        defaultValue={filters.q}
        clearHref={AUDITS_PATH}
      />
      {result.items.length === 0 ? (
        filters.q ? (
          <EmptyState
            title="No audits match your search"
            description="Check the spelling or search for part of the address."
            action={
              <Link href={AUDITS_PATH} className={buttonClasses({ variant: "secondary" })}>
                Clear search
              </Link>
            }
          />
        ) : (
          <EmptyState
            title="No audits yet"
            description="Audits appear here when visitors test a website on the public page."
          />
        )
      ) : (
        <>
          <p className="text-sm text-slate-600" aria-live="polite">
            Showing {firstItem}–{lastItem} of {pluralize(result.total, "audit")}
          </p>
          <Table caption="Audits">
            <TableHead>
              <tr>
                <Th>Website</Th>
                <Th>Status</Th>
                <Th>Mobile perf.</Th>
                <Th>Desktop perf.</Th>
                <Th>AI</Th>
                <Th>Leads</Th>
                <Th>Date</Th>
                <Th>
                  <span className="sr-only">Report</span>
                </Th>
              </tr>
            </TableHead>
            <tbody>
              {result.items.map((audit) => (
                <Tr key={audit.id}>
                  <Td className="max-w-xs">
                    <p className="font-medium text-slate-900">{audit.hostname}</p>
                    <p className="truncate text-xs text-slate-600" title={audit.url}>
                      {audit.url}
                    </p>
                  </Td>
                  <Td>
                    <AuditStatusBadge status={audit.status} />
                  </Td>
                  <Td>
                    <ScoreBadge score={audit.mobilePerformance} bands={SCORE_BANDS} />
                  </Td>
                  <Td>
                    <ScoreBadge score={audit.desktopPerformance} bands={SCORE_BANDS} />
                  </Td>
                  <Td>
                    <StepStatusBadge status={audit.aiStatus} />
                  </Td>
                  <Td className="tabular-nums">{audit.leadCount}</Td>
                  <Td className="whitespace-nowrap">
                    <time dateTime={audit.createdAt}>{formatDateTime(audit.createdAt)}</time>
                  </Td>
                  <Td>
                    <Link
                      href={`/audit/${audit.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-brand-gold-dark underline underline-offset-2"
                    >
                      View report
                      <ExternalLink aria-hidden="true" className="size-3.5" />
                      <span className="sr-only">for {audit.hostname} (opens in a new tab)</span>
                    </Link>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            label="Audits pages"
            page={result.page}
            totalPages={result.totalPages}
            hrefForPage={(page) => buildHref(AUDITS_PATH, { q: filters.q, page })}
          />
        </>
      )}
    </div>
  );
}
